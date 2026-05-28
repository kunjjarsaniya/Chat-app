import FollowRequest from '../models/FollowRequest.js';
import Notification from '../models/Notification.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import mongoose from 'mongoose';

const emitCountUpdate = async (io, userId) => {
  if (!io) return;
  const user = await User.findById(userId).select('followersCount followingCount');
  if (!user) return;
  io.to(`user:${userId}`).emit('user:counts-updated', {
    userId,
    followersCount: user.followersCount,
    followingCount: user.followingCount
  });
};

let _isReplicaSet = null;

const checkReplicaSet = () => {
  if (_isReplicaSet !== null) return _isReplicaSet;
  try {
    const topology = mongoose.connection.client?.topology;
    _isReplicaSet = topology &&
      (topology.s?.type === 'ReplicaSetNoPrimary' || topology.s?.type === 'ReplicaSetWithPrimary');
  } catch {
    _isReplicaSet = false;
  }
  return _isReplicaSet;
};

const withTransaction = async (operations) => {
  if (!checkReplicaSet()) {
    await operations(null);
    return;
  }
  let session;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
    await operations(session);
    await session.commitTransaction();
  } catch (txErr) {
    if (session) {
      try { await session.abortTransaction(); } catch {}
    }
    throw txErr;
  } finally {
    if (session) await session.endSession();
  }
};

export const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 1) {
      return res.status(200).json([]);
    }

    const currentUser = await User.findById(req.user._id).select('following followers blockedUsers');
    const blockedByMe = currentUser?.blockedUsers || [];
    const blockedByMeIds = blockedByMe.map(id => id.toString());

    const trimmed = q.trim();

    let queryFilter;
    if (mongoose.Types.ObjectId.isValid(trimmed)) {
      queryFilter = { _id: new mongoose.Types.ObjectId(trimmed) };
    } else {
      const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      queryFilter = { username: new RegExp('^' + escaped + '$', 'i') };
    }

    const users = await User.find({
      $and: [
        { _id: { $ne: req.user._id } },
        queryFilter,
        { _id: { $nin: blockedByMeIds } },
        { blockedUsers: { $ne: req.user._id } }
      ]
    }).select('name username avatarUrl bio followersCount followingCount isOnline lastSeen').limit(20);

    const userIds = users.map(u => u._id);

    const pendingRequests = await FollowRequest.find({
      $or: [
        { from: req.user._id, to: { $in: userIds }, status: 'pending' },
        { to: req.user._id, from: { $in: userIds }, status: 'pending' }
      ]
    });

    const followingSet = new Set((currentUser?.following || []).map(id => id.toString()));
    const followersSet = new Set((currentUser?.followers || []).map(id => id.toString()));

    const pendingMap = {};
    for (const fr of pendingRequests) {
      const otherId = fr.from.equals(req.user._id) ? fr.to.toString() : fr.from.toString();
      pendingMap[otherId] = fr.from.equals(req.user._id) ? 'pending-sent' : 'pending-received';
    }

    const results = users.map(u => {
      const uid = u._id.toString();
      let status = 'none';
      if (pendingMap[uid]) {
        status = pendingMap[uid];
      } else if (followingSet.has(uid) && followersSet.has(uid)) {
        status = 'mutual';
      } else if (followingSet.has(uid)) {
        status = 'following';
      } else if (followersSet.has(uid)) {
        status = 'follows-you';
      }

      const showOnline = status === 'mutual';

      return {
        _id: u._id,
        name: u.name,
        username: u.username,
        avatarUrl: u.avatarUrl,
        bio: u.bio,
        followersCount: u.followersCount,
        followingCount: u.followingCount,
        isOnline: showOnline ? u.isOnline : undefined,
        lastSeen: showOnline ? u.lastSeen : undefined,
        followStatus: status
      };
    });

    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const sendFollowRequest = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({ message: 'You cannot follow yourself', code: 'SELF_ACTION' });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found', code: 'USER_NOT_FOUND' });
    }

    const currentUser = await User.findById(req.user._id).select('following blockedUsers');
    if ((currentUser.following || []).some(f => f.toString() === targetUserId)) {
      return res.status(400).json({ message: 'Already following this user', code: 'ALREADY_FOLLOWING' });
    }

    if ((currentUser.blockedUsers || []).some(id => id.toString() === targetUserId)) {
      return res.status(400).json({ message: 'Cannot follow a blocked user', code: 'USER_BLOCKED' });
    }
    if ((targetUser.blockedUsers || []).some(id => id.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'This user has blocked you', code: 'BLOCKED_BY_USER' });
    }

    // Check if there is a pending request from target to sender (Cross Request Auto Accept)
    const crossRequest = await FollowRequest.findOne({
      from: targetUserId,
      to: req.user._id,
      status: 'pending'
    });

    if (crossRequest) {
      const [p1, p2] = [req.user._id, targetUserId].sort((a, b) => a.toString().localeCompare(b.toString()));

      try {
        await withTransaction(async (session) => {
          await FollowRequest.findByIdAndDelete(crossRequest._id, { session });

          await Notification.deleteMany({
            recipientId: req.user._id,
            fromUserId: targetUserId,
            type: 'follow_request'
          }, { session });

          const [userA, userB] = await Promise.all([
            User.findById(req.user._id).session(session),
            User.findById(targetUserId).session(session)
          ]);

          if (!userA.following.some(id => id.equals(targetUserId))) {
            userA.following.push(targetUserId);
          }
          if (!userA.followers.some(id => id.equals(targetUserId))) {
            userA.followers.push(targetUserId);
          }
          userA.followingCount = userA.following.length;
          userA.followersCount = userA.followers.length;

          if (!userB.following.some(id => id.equals(req.user._id))) {
            userB.following.push(req.user._id);
          }
          if (!userB.followers.some(id => id.equals(req.user._id))) {
            userB.followers.push(req.user._id);
          }
          userB.followingCount = userB.following.length;
          userB.followersCount = userB.followers.length;

          await Promise.all([
            userA.save({ session }),
            userB.save({ session })
          ]);

          const existingConv = await Conversation.findOne({ participants: { $all: [p1, p2], $size: 2 } }).session(session);
          if (!existingConv) {
            await Conversation.create([{
              participants: [p1, p2],
              unreadCounts: new Map([[p1.toString(), 0], [p2.toString(), 0]])
            }], { session });
          }
        });
      } catch {
        await FollowRequest.findByIdAndDelete(crossRequest._id);

        await Notification.deleteMany({
          recipientId: req.user._id,
          fromUserId: targetUserId,
          type: 'follow_request'
        });

        const [userA, userB] = await Promise.all([
          User.findById(req.user._id),
          User.findById(targetUserId)
        ]);

        if (!userA.following.some(id => id.equals(targetUserId))) {
          userA.following.push(targetUserId);
        }
        if (!userA.followers.some(id => id.equals(targetUserId))) {
          userA.followers.push(targetUserId);
        }
        userA.followingCount = userA.following.length;
        userA.followersCount = userA.followers.length;

        if (!userB.following.some(id => id.equals(req.user._id))) {
          userB.following.push(req.user._id);
        }
        if (!userB.followers.some(id => id.equals(req.user._id))) {
          userB.followers.push(req.user._id);
        }
        userB.followingCount = userB.following.length;
        userB.followersCount = userB.followers.length;

        await Promise.all([userA.save(), userB.save()]);

        const existingConv = await Conversation.findOne({ participants: { $all: [p1, p2], $size: 2 } });
        if (!existingConv) {
          await Conversation.create({
            participants: [p1, p2],
            unreadCounts: new Map([[p1.toString(), 0], [p2.toString(), 0]])
          });
        }
      }

      await Promise.all([
        emitCountUpdate(req.io, req.user._id.toString()),
        emitCountUpdate(req.io, targetUserId)
      ]);

      if (req.io) {
        req.io.to(`user:${req.user._id.toString()}`).emit('follow:accepted', {
          targetUserId: req.user._id.toString(),
          byUserId: targetUserId
        });
        req.io.to(`user:${targetUserId}`).emit('follow:accepted', {
          targetUserId,
          byUserId: req.user._id.toString()
        });
      }

      return res.status(200).json({ message: 'Now following (mutual)' });
    }

    // If target already follows sender, auto-mutual (no pending request)
    if ((targetUser.following || []).some(f => f.toString() === req.user._id.toString())) {
      const [p1, p2] = [req.user._id, targetUserId].sort((a, b) => a.toString().localeCompare(b.toString()));

      try {
        await withTransaction(async (session) => {
          const [userA, userB] = await Promise.all([
            User.findById(req.user._id).session(session),
            User.findById(targetUserId).session(session)
          ]);

          if (!userA.following.some(id => id.equals(targetUserId))) {
            userA.following.push(targetUserId);
          }
          if (!userA.followers.some(id => id.equals(targetUserId))) {
            userA.followers.push(targetUserId);
          }
          userA.followingCount = userA.following.length;
          userA.followersCount = userA.followers.length;

          if (!userB.following.some(id => id.equals(req.user._id))) {
            userB.following.push(req.user._id);
          }
          if (!userB.followers.some(id => id.equals(req.user._id))) {
            userB.followers.push(req.user._id);
          }
          userB.followingCount = userB.following.length;
          userB.followersCount = userB.followers.length;

          await Promise.all([
            userA.save({ session }),
            userB.save({ session })
          ]);

          const existingConv = await Conversation.findOne({ participants: { $all: [p1, p2], $size: 2 } }).session(session);
          if (!existingConv) {
            await Conversation.create([{
              participants: [p1, p2],
              unreadCounts: new Map([[p1.toString(), 0], [p2.toString(), 0]])
            }], { session });
          }
        });
      } catch {
        const [userA, userB] = await Promise.all([
          User.findById(req.user._id),
          User.findById(targetUserId)
        ]);

        if (!userA.following.some(id => id.equals(targetUserId))) {
          userA.following.push(targetUserId);
        }
        if (!userA.followers.some(id => id.equals(targetUserId))) {
          userA.followers.push(targetUserId);
        }
        userA.followingCount = userA.following.length;
        userA.followersCount = userA.followers.length;

        if (!userB.following.some(id => id.equals(req.user._id))) {
          userB.following.push(req.user._id);
        }
        if (!userB.followers.some(id => id.equals(req.user._id))) {
          userB.followers.push(req.user._id);
        }
        userB.followingCount = userB.following.length;
        userB.followersCount = userB.followers.length;

        await Promise.all([userA.save(), userB.save()]);

        const existingConv = await Conversation.findOne({ participants: { $all: [p1, p2], $size: 2 } });
        if (!existingConv) {
          await Conversation.create({
            participants: [p1, p2],
            unreadCounts: new Map([[p1.toString(), 0], [p2.toString(), 0]])
          });
        }
      }

      await Promise.all([
        emitCountUpdate(req.io, req.user._id.toString()),
        emitCountUpdate(req.io, targetUserId)
      ]);

      if (req.io) {
        req.io.to(`user:${req.user._id.toString()}`).emit('follow:accepted', {
          targetUserId: req.user._id.toString(),
          byUserId: targetUserId
        });
        req.io.to(`user:${targetUserId}`).emit('follow:accepted', {
          targetUserId,
          byUserId: req.user._id.toString()
        });
      }

      return res.status(200).json({ message: 'Now following (mutual)' });
    }

    const existing = await FollowRequest.findOne({
      from: req.user._id,
      to: targetUserId
    });

    if (existing) {
      if (existing.status === 'pending') {
        return res.status(400).json({ message: 'Request already pending', code: 'REQUEST_PENDING' });
      }
      if (existing.status === 'declined') {
        // Since we delete declined requests, this is theoretically unreachable, but keep for robustness.
        existing.status = 'pending';
        await existing.save();
        res.status(200).json({ message: 'Follow request sent', request: existing });
        return;
      }
    }

    try {
      await FollowRequest.create({
        from: req.user._id,
        to: targetUserId,
        status: 'pending'
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({ message: 'Request already pending', code: 'REQUEST_PENDING' });
      }
      throw err;
    }

    const notif = await Notification.create({
      recipientId: targetUserId,
      type: 'follow_request',
      fromUserId: req.user._id
    });

    if (req.io) {
      req.io.to(`user:${targetUserId}`).emit('notification:new', notif);
      const fromUser = req.user;
      req.io.to(`user:${targetUserId}`).emit('follow:request-sent', {
        targetUserId,
        fromUserId: req.user._id,
        fromUsername: fromUser.username,
        fromName: fromUser.name,
        fromAvatarUrl: fromUser.avatarUrl
      });
    }

    res.status(201).json({ message: 'Follow request sent' });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const cancelFollowRequest = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({ message: 'Cannot cancel request with yourself' });
    }

    const targetUser = await User.findById(targetUserId).select('_id');
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const request = await FollowRequest.findOneAndDelete({
      from: req.user._id,
      to: targetUserId,
      status: 'pending'
    });

    if (!request) {
      return res.status(404).json({ message: 'No pending follow request found' });
    }

    // Clean up follow request notification
    await Notification.deleteMany({
      recipientId: targetUserId,
      fromUserId: req.user._id,
      type: 'follow_request'
    });

    res.status(200).json({ message: 'Follow request cancelled' });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const acceptFollowRequest = async (req, res) => {
  try {
    const request = await FollowRequest.findById(req.params.requestId);

    if (!request) {
      return res.status(404).json({ message: 'Follow request not found' });
    }

    if (request.to.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to accept this request' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request is no longer pending' });
    }

    const followerId = request.from;
    const followingId = request.to;

    // Case 11: Revalidate that both users exist and no blocks are present
    const follower = await User.findById(followerId);
    if (!follower) {
      await FollowRequest.findByIdAndDelete(request._id);
      await Notification.deleteMany({
        recipientId: req.user._id,
        fromUserId: followerId,
        type: 'follow_request'
      });
      return res.status(404).json({ message: 'Requester user no longer exists' });
    }

    const recipient = await User.findById(followingId);
    if (!recipient) {
      return res.status(404).json({ message: 'Recipient user no longer exists' });
    }

    const isBlocked = (recipient.blockedUsers || []).some(id => id.toString() === followerId.toString()) ||
                      (follower.blockedUsers || []).some(id => id.toString() === followingId.toString());
    if (isBlocked) {
      await FollowRequest.findByIdAndDelete(request._id);
      await Notification.deleteMany({
        recipientId: req.user._id,
        fromUserId: followerId,
        type: 'follow_request'
      });
      return res.status(403).json({ message: 'Action blocked due to block relationship' });
    }

    const [p1, p2] = [followerId, followingId].sort((a, b) => a.toString().localeCompare(b.toString()));

    try {
      await withTransaction(async (session) => {
        await FollowRequest.findByIdAndDelete(request._id, { session });

        await Notification.deleteMany({
          recipientId: req.user._id,
          fromUserId: followerId,
          type: 'follow_request'
        }, { session });

        const [userA, userB] = await Promise.all([
          User.findById(followerId).session(session),
          User.findById(followingId).session(session)
        ]);

        if (!userA.following.some(id => id.equals(followingId))) {
          userA.following.push(followingId);
        }
        if (!userA.followers.some(id => id.equals(followingId))) {
          userA.followers.push(followingId);
        }
        userA.followingCount = userA.following.length;
        userA.followersCount = userA.followers.length;

        if (!userB.following.some(id => id.equals(followerId))) {
          userB.following.push(followerId);
        }
        if (!userB.followers.some(id => id.equals(followerId))) {
          userB.followers.push(followerId);
        }
        userB.followingCount = userB.following.length;
        userB.followersCount = userB.followers.length;

        await Promise.all([
          userA.save({ session }),
          userB.save({ session })
        ]);

        const existingConv = await Conversation.findOne({ participants: { $all: [p1, p2], $size: 2 } }).session(session);
        if (!existingConv) {
          await Conversation.create([{
            participants: [p1, p2],
            unreadCounts: new Map([[p1.toString(), 0], [p2.toString(), 0]])
          }], { session });
        }
      });
    } catch {
      await FollowRequest.findByIdAndDelete(request._id);

      await Notification.deleteMany({
        recipientId: req.user._id,
        fromUserId: followerId,
        type: 'follow_request'
      });

      const [userA, userB] = await Promise.all([
        User.findById(followerId),
        User.findById(followingId)
      ]);

      if (!userA.following.some(id => id.equals(followingId))) {
        userA.following.push(followingId);
      }
      if (!userA.followers.some(id => id.equals(followingId))) {
        userA.followers.push(followingId);
      }
      userA.followingCount = userA.following.length;
      userA.followersCount = userA.followers.length;

      if (!userB.following.some(id => id.equals(followerId))) {
        userB.following.push(followerId);
      }
      if (!userB.followers.some(id => id.equals(followerId))) {
        userB.followers.push(followerId);
      }
      userB.followingCount = userB.following.length;
      userB.followersCount = userB.followers.length;

      await Promise.all([userA.save(), userB.save()]);

      const existingConv = await Conversation.findOne({ participants: { $all: [p1, p2], $size: 2 } });
      if (!existingConv) {
        await Conversation.create({
          participants: [p1, p2],
          unreadCounts: new Map([[p1.toString(), 0], [p2.toString(), 0]])
        });
      }
    }

    const [notif] = await Promise.all([
      Notification.create({
        recipientId: followerId,
        type: 'follow_accepted',
        fromUserId: followingId
      })
    ]);

    await Promise.all([
      emitCountUpdate(req.io, followerId.toString()),
      emitCountUpdate(req.io, followingId.toString())
    ]);

    if (req.io) {
      req.io.to(`user:${followerId.toString()}`).emit('notification:new', notif);
      req.io.to(`user:${followerId.toString()}`).emit('follow:accepted', {
        targetUserId: followerId.toString(),
        byUserId: followingId.toString()
      });
    }

    res.status(200).json({ message: 'Follow request accepted' });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const declineFollowRequest = async (req, res) => {
  try {
    const request = await FollowRequest.findById(req.params.requestId);

    if (!request) {
      return res.status(404).json({ message: 'Follow request not found' });
    }

    if (request.to.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to decline this request' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request is no longer pending' });
    }

    await FollowRequest.findByIdAndDelete(request._id);

    // Clean up follow request notification
    await Notification.deleteMany({
      recipientId: req.user._id,
      fromUserId: request.from,
      type: 'follow_request'
    });

    if (req.io) {
      req.io.to(`user:${request.from.toString()}`).emit('follow:declined', {
        byUserId: req.user._id.toString()
      });
    }

    res.status(200).json({ message: 'Follow request declined' });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const removeFollower = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({ message: 'Cannot perform this action on yourself' });
    }

    const currentUser = await User.findById(req.user._id).select('followers following');
    if (!(currentUser.followers || []).some(f => f.toString() === targetUserId)) {
      return res.status(404).json({ message: 'Follower not found' });
    }

    try {
      await withTransaction(async (session) => {
        const [userA, userB] = await Promise.all([
          User.findById(req.user._id).session(session),
          User.findById(targetUserId).session(session)
        ]);

        userA.following = userA.following.filter(id => !id.equals(targetUserId));
        userA.followers = userA.followers.filter(id => !id.equals(targetUserId));
        userA.followingCount = userA.following.length;
        userA.followersCount = userA.followers.length;

        userB.following = userB.following.filter(id => !id.equals(req.user._id));
        userB.followers = userB.followers.filter(id => !id.equals(req.user._id));
        userB.followingCount = userB.following.length;
        userB.followersCount = userB.followers.length;

        await Promise.all([
          userA.save({ session }),
          userB.save({ session })
        ]);

        await deleteConversationBetween(req.user._id, targetUserId, session, req.io);
      });
    } catch {
      const [userA, userB] = await Promise.all([
        User.findById(req.user._id),
        User.findById(targetUserId)
      ]);

      userA.following = userA.following.filter(id => !id.equals(targetUserId));
      userA.followers = userA.followers.filter(id => !id.equals(targetUserId));
      userA.followingCount = userA.following.length;
      userA.followersCount = userA.followers.length;

      userB.following = userB.following.filter(id => !id.equals(req.user._id));
      userB.followers = userB.followers.filter(id => !id.equals(req.user._id));
      userB.followingCount = userB.following.length;
      userB.followersCount = userB.followers.length;

      await Promise.all([userA.save(), userB.save()]);

      await deleteConversationBetween(req.user._id, targetUserId, null, req.io);
    }

    await Promise.all([
      emitCountUpdate(req.io, targetUserId),
      emitCountUpdate(req.io, req.user._id.toString())
    ]);

    res.status(200).json({ message: 'Follower removed' });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

const deleteConversationBetween = async (userIdA, userIdB, session, io) => {
  const [p1, p2] = [userIdA, userIdB].sort((a, b) => a.toString().localeCompare(b.toString()));
  
  // Find conversation
  const query = { participants: { $all: [p1, p2], $size: 2 } };
  const conversation = await Conversation.findOne(query, null, session ? { session } : {});
  
  if (conversation) {
    // Delete all messages
    await Message.deleteMany(
      { conversationId: conversation._id },
      session ? { session } : {}
    );
    
    // Reset conversation document properties
    conversation.lastMessage = null;
    conversation.lastMessageAt = null;
    conversation.unreadCounts = new Map([[p1.toString(), 0], [p2.toString(), 0]]);
    await conversation.save(session ? { session } : {});
    
    // Notify clients to clear active chat from their state
    if (io) {
      io.to(`conversation:${conversation._id}`).emit('conversation:deleted', {
        conversationId: conversation._id.toString()
      });
    }
  }
};

export const unfollowUser = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({ message: 'Cannot unfollow yourself' });
    }

    const targetUser = await User.findById(targetUserId).select('_id');
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const currentUser = await User.findById(req.user._id);
    const isFollowing = (currentUser.following || []).some(f => f.toString() === targetUserId);
    if (!isFollowing) {
      return res.status(404).json({ message: 'Not following this user' });
    }

    try {
      await withTransaction(async (session) => {
        const [userA, userB] = await Promise.all([
          User.findById(req.user._id).session(session),
          User.findById(targetUserId).session(session)
        ]);

        userA.following = userA.following.filter(id => !id.equals(targetUserId));
        userA.followers = userA.followers.filter(id => !id.equals(targetUserId));
        userA.followingCount = userA.following.length;
        userA.followersCount = userA.followers.length;

        userB.following = userB.following.filter(id => !id.equals(req.user._id));
        userB.followers = userB.followers.filter(id => !id.equals(req.user._id));
        userB.followingCount = userB.following.length;
        userB.followersCount = userB.followers.length;

        await Promise.all([
          userA.save({ session }),
          userB.save({ session })
        ]);

        await deleteConversationBetween(req.user._id, targetUserId, session, req.io);
      });
    } catch {
      const [userA, userB] = await Promise.all([
        User.findById(req.user._id),
        User.findById(targetUserId)
      ]);

      userA.following = userA.following.filter(id => !id.equals(targetUserId));
      userA.followers = userA.followers.filter(id => !id.equals(targetUserId));
      userA.followingCount = userA.following.length;
      userA.followersCount = userA.followers.length;

      userB.following = userB.following.filter(id => !id.equals(req.user._id));
      userB.followers = userB.followers.filter(id => !id.equals(req.user._id));
      userB.followingCount = userB.following.length;
      userB.followersCount = userB.followers.length;

      await Promise.all([userA.save(), userB.save()]);

      await deleteConversationBetween(req.user._id, targetUserId, null, req.io);
    }

    await Promise.all([
      emitCountUpdate(req.io, req.user._id.toString()),
      emitCountUpdate(req.io, targetUserId)
    ]);

    res.status(200).json({ message: 'Unfollowed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const getFollowers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const targetUserId = req.query.userId || req.user._id.toString();

    if (targetUserId !== req.user._id.toString()) {
      const [currentUser, targetUser] = await Promise.all([
        User.findById(req.user._id).select('following'),
        User.findById(targetUserId).select('following')
      ]);
      if (!targetUser) {
        return res.status(404).json({ message: 'User not found' });
      }
      const iFollowThem = (currentUser.following || []).some(f => f.toString() === targetUserId);
      const theyFollowMe = (targetUser.following || []).some(f => f.toString() === req.user._id.toString());
      if (!iFollowThem || !theyFollowMe) {
        return res.status(403).json({ message: 'Private' });
      }
    }

    const target = await User.findById(targetUserId).select('followers');
    const followerIds = target?.followers || [];
    const total = followerIds.length;
    const paginatedIds = followerIds.slice(skip, skip + limit);

    const currentUser = await User.findById(req.user._id).select('following');
    const followingSet = new Set((currentUser.following || []).map(f => f.toString()));

    const followerDocs = await User.find({ _id: { $in: paginatedIds } })
      .select('name username avatarUrl bio isOnline lastSeen')
      .sort({ createdAt: -1 });

    const followers = followerDocs.map(u => {
      const uid = u._id.toString();
      const isMutual = followingSet.has(uid);
      return {
        _id: u._id,
        name: u.name,
        username: u.username,
        avatarUrl: u.avatarUrl,
        bio: u.bio,
        isOnline: isMutual ? u.isOnline : undefined,
        lastSeen: isMutual ? u.lastSeen : undefined,
        followStatus: isMutual ? 'mutual' : 'follows-you'
      };
    });

    res.status(200).json({
      followers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const getFollowing = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const targetUserId = req.query.userId || req.user._id.toString();

    if (targetUserId !== req.user._id.toString()) {
      const [currentUser, targetUser] = await Promise.all([
        User.findById(req.user._id).select('following'),
        User.findById(targetUserId).select('following')
      ]);
      if (!targetUser) {
        return res.status(404).json({ message: 'User not found' });
      }
      const iFollowThem = (currentUser.following || []).some(f => f.toString() === targetUserId);
      const theyFollowMe = (targetUser.following || []).some(f => f.toString() === req.user._id.toString());
      if (!iFollowThem || !theyFollowMe) {
        return res.status(403).json({ message: 'Private' });
      }
    }

    const target = await User.findById(targetUserId).select('following');
    const followingIds = target?.following || [];
    const total = followingIds.length;
    const paginatedIds = followingIds.slice(skip, skip + limit);

    const currentUser = await User.findById(req.user._id).select('followers');
    const followersSet = new Set((currentUser.followers || []).map(f => f.toString()));

    const followingDocs = await User.find({ _id: { $in: paginatedIds } })
      .select('name username avatarUrl bio isOnline lastSeen')
      .sort({ createdAt: -1 });

    const following = followingDocs.map(u => {
      const uid = u._id.toString();
      const isMutual = followersSet.has(uid);
      return {
        _id: u._id,
        name: u.name,
        username: u.username,
        avatarUrl: u.avatarUrl,
        bio: u.bio,
        isOnline: isMutual ? u.isOnline : undefined,
        lastSeen: isMutual ? u.lastSeen : undefined,
        followStatus: isMutual ? 'mutual' : 'following'
      };
    });

    res.status(200).json({
      following,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const getPendingRequests = async (req, res) => {
  try {
    const requests = await FollowRequest.find({ to: req.user._id, status: 'pending' })
      .populate('from', 'name username avatarUrl bio isOnline lastSeen')
      .sort({ createdAt: -1 });

    const pending = requests.map(r => ({
      _id: r._id,
      user: r.from,
      createdAt: r.createdAt
    }));

    res.status(200).json(pending);
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const syncFollowCounts = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('following followers followingCount followersCount');
    user.followingCount = user.following.length;
    user.followersCount = user.followers.length;
    await user.save();
    res.status(200).json({
      message: 'Counts synced',
      followingCount: user.followingCount,
      followersCount: user.followersCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const getFollowStatus = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    if (req.user._id.toString() === targetUserId) {
      return res.status(200).json({ status: 'self' });
    }

    const [currentUser, targetUser] = await Promise.all([
      User.findById(req.user._id).select('following followers blockedUsers'),
      User.findById(targetUserId).select('following followers blockedUsers')
    ]);

    if (!targetUser) {
      return res.status(200).json({ status: 'none' });
    }

    if ((currentUser.blockedUsers || []).some(id => id.toString() === targetUserId)) {
      return res.status(200).json({ status: 'blocked' });
    }
    if ((targetUser.blockedUsers || []).some(id => id.toString() === req.user._id.toString())) {
      return res.status(200).json({ status: 'blocked-you' });
    }

    const iFollowThem = (currentUser.following || []).some(f => f.toString() === targetUserId);
    const theyFollowMe = (targetUser.following || []).some(f => f.toString() === req.user._id.toString());

    if (iFollowThem && theyFollowMe) {
      return res.status(200).json({ status: 'mutual' });
    }
    if (iFollowThem) {
      return res.status(200).json({ status: 'following' });
    }
    if (theyFollowMe) {
      return res.status(200).json({ status: 'follows-you' });
    }

    const pendingReq = await FollowRequest.findOne({
      $or: [
        { from: req.user._id, to: targetUserId, status: 'pending' },
        { from: targetUserId, to: req.user._id, status: 'pending' }
      ]
    });

    if (pendingReq) {
      if (pendingReq.from.equals(req.user._id)) {
        return res.status(200).json({ status: 'pending-sent' });
      }
      return res.status(200).json({ status: 'pending-received' });
    }

    return res.status(200).json({ status: 'none' });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const blockUser = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({ message: 'Cannot block yourself', code: 'SELF_ACTION' });
    }

    const targetUser = await User.findById(targetUserId).select('_id');
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found', code: 'USER_NOT_FOUND' });
    }

    const currentUser = await User.findById(req.user._id).select('blockedUsers following followers');
    if ((currentUser.blockedUsers || []).some(id => id.toString() === targetUserId)) {
      return res.status(400).json({ message: 'User already blocked', code: 'ALREADY_BLOCKED' });
    }

    try {
      await withTransaction(async (session) => {
        const [userA, userB] = await Promise.all([
          User.findById(req.user._id).session(session),
          User.findById(targetUserId).session(session)
        ]);

        if (!userA.blockedUsers.some(id => id.equals(targetUserId))) {
          userA.blockedUsers.push(targetUserId);
        }

        userA.following = userA.following.filter(id => !id.equals(targetUserId));
        userA.followers = userA.followers.filter(id => !id.equals(targetUserId));
        userA.followingCount = userA.following.length;
        userA.followersCount = userA.followers.length;

        userB.following = userB.following.filter(id => !id.equals(req.user._id));
        userB.followers = userB.followers.filter(id => !id.equals(req.user._id));
        userB.followingCount = userB.following.length;
        userB.followersCount = userB.followers.length;

        await Promise.all([
          userA.save({ session }),
          userB.save({ session })
        ]);

        await FollowRequest.deleteMany({
          $or: [
            { from: req.user._id, to: targetUserId },
            { from: targetUserId, to: req.user._id }
          ]
        }, { session });

        await Notification.deleteMany({
          $or: [
            { recipientId: req.user._id, fromUserId: targetUserId },
            { recipientId: targetUserId, fromUserId: req.user._id }
          ]
        }, { session });

        await deleteConversationBetween(req.user._id, targetUserId, session, req.io);
      });
    } catch {
      const [userA, userB] = await Promise.all([
        User.findById(req.user._id),
        User.findById(targetUserId)
      ]);

      if (!userA.blockedUsers.some(id => id.equals(targetUserId))) {
        userA.blockedUsers.push(targetUserId);
      }

      userA.following = userA.following.filter(id => !id.equals(targetUserId));
      userA.followers = userA.followers.filter(id => !id.equals(targetUserId));
      userA.followingCount = userA.following.length;
      userA.followersCount = userA.followers.length;

      userB.following = userB.following.filter(id => !id.equals(req.user._id));
      userB.followers = userB.followers.filter(id => !id.equals(req.user._id));
      userB.followingCount = userB.following.length;
      userB.followersCount = userB.followers.length;

      await Promise.all([userA.save(), userB.save()]);

      await FollowRequest.deleteMany({
        $or: [
          { from: req.user._id, to: targetUserId },
          { from: targetUserId, to: req.user._id }
        ]
      });

      await Notification.deleteMany({
        $or: [
          { recipientId: req.user._id, fromUserId: targetUserId },
          { recipientId: targetUserId, fromUserId: req.user._id }
        ]
      });

      await deleteConversationBetween(req.user._id, targetUserId, null, req.io);
    }

    await Promise.all([
      emitCountUpdate(req.io, req.user._id.toString()),
      emitCountUpdate(req.io, targetUserId)
    ]);

    if (req.io) {
      req.io.to(`user:${targetUserId}`).emit('user:blocked', { byUserId: req.user._id.toString() });
    }

    res.status(200).json({ message: 'User blocked' });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const unblockUser = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({ message: 'Cannot unblock yourself', code: 'SELF_ACTION' });
    }

    const currentUser = await User.findById(req.user._id).select('blockedUsers');
    if (!(currentUser.blockedUsers || []).some(id => id.toString() === targetUserId)) {
      return res.status(404).json({ message: 'User is not blocked', code: 'NOT_BLOCKED' });
    }

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { blockedUsers: targetUserId }
    });

    if (req.io) {
      req.io.to(`user:${targetUserId}`).emit('user:unblocked', { byUserId: req.user._id.toString() });
    }

    res.status(200).json({ message: 'User unblocked' });
  } catch (error) {
    res.status(500).json({ message: error.message, code: 'INTERNAL_ERROR' });
  }
};

export const getBlockedUsers = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('blockedUsers', 'name username avatarUrl bio')
      .select('blockedUsers');
    res.status(200).json(user?.blockedUsers || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
