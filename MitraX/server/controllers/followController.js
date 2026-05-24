import FollowRequest from '../models/FollowRequest.js';
import Notification from '../models/Notification.js';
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

export const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 1) {
      return res.status(200).json([]);
    }

    const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactRegex = new RegExp('^' + escaped + '$', 'i');
    const users = await User.find({
      $and: [
        { _id: { $ne: req.user._id } },
        { username: exactRegex }
      ]
    }).select('name username avatarUrl bio followersCount followingCount isOnline lastSeen').limit(20);

    const userIds = users.map(u => u._id);

    const [pendingRequests, currentUser] = await Promise.all([
      FollowRequest.find({
        $or: [
          { from: req.user._id, to: { $in: userIds }, status: 'pending' },
          { to: req.user._id, from: { $in: userIds }, status: 'pending' }
        ]
      }),
      User.findById(req.user._id).select('following followers')
    ]);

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
    res.status(500).json({ message: error.message });
  }
};

export const sendFollowRequest = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({ message: 'Cannot follow yourself' });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const currentUser = await User.findById(req.user._id).select('following');
    if ((currentUser.following || []).some(f => f.toString() === targetUserId)) {
      return res.status(400).json({ message: 'Already following this user' });
    }

    const existing = await FollowRequest.findOne({
      from: req.user._id,
      to: targetUserId
    });

    if (existing) {
      if (existing.status === 'pending') {
        return res.status(400).json({ message: 'Follow request already sent' });
      }
      existing.status = 'pending';
      await existing.save();
      res.status(200).json({ message: 'Follow request sent', request: existing });
      return;
    }

    await FollowRequest.create({
      from: req.user._id,
      to: targetUserId,
      status: 'pending'
    });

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
    res.status(500).json({ message: error.message });
  }
};

export const cancelFollowRequest = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    const request = await FollowRequest.findOneAndDelete({
      from: req.user._id,
      to: targetUserId,
      status: 'pending'
    });

    if (!request) {
      return res.status(404).json({ message: 'No pending follow request found' });
    }

    res.status(200).json({ message: 'Follow request cancelled' });
  } catch (error) {
    res.status(500).json({ message: error.message });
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

    await FollowRequest.findByIdAndDelete(request._id);

    await Promise.all([
      User.findByIdAndUpdate(followerId, {
        $inc: { followingCount: 1 },
        $addToSet: { following: followingId }
      }),
      User.findByIdAndUpdate(followingId, {
        $inc: { followersCount: 1 },
        $addToSet: { followers: followerId }
      })
    ]);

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
    res.status(500).json({ message: error.message });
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

    if (req.io) {
      req.io.to(`user:${request.from.toString()}`).emit('follow:declined', {
        byUserId: req.user._id.toString()
      });
    }

    res.status(200).json({ message: 'Follow request declined' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const removeFollower = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    const currentUser = await User.findById(req.user._id).select('followers');
    if (!(currentUser.followers || []).some(f => f.toString() === targetUserId)) {
      return res.status(404).json({ message: 'Follower not found' });
    }

    await Promise.all([
      User.findByIdAndUpdate(targetUserId, {
        $inc: { followingCount: -1 },
        $pull: { following: req.user._id }
      }),
      User.findByIdAndUpdate(req.user._id, {
        $inc: { followersCount: -1 },
        $pull: { followers: targetUserId }
      })
    ]);

    await Promise.all([
      emitCountUpdate(req.io, targetUserId),
      emitCountUpdate(req.io, req.user._id.toString())
    ]);

    res.status(200).json({ message: 'Follower removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const unfollowUser = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    const currentUser = await User.findById(req.user._id).select('following');
    if (!(currentUser.following || []).some(f => f.toString() === targetUserId)) {
      return res.status(404).json({ message: 'Not following this user' });
    }

    await Promise.all([
      User.findByIdAndUpdate(req.user._id, {
        $inc: { followingCount: -1 },
        $pull: { following: targetUserId }
      }),
      User.findByIdAndUpdate(targetUserId, {
        $inc: { followersCount: -1 },
        $pull: { followers: req.user._id }
      })
    ]);

    await Promise.all([
      emitCountUpdate(req.io, req.user._id.toString()),
      emitCountUpdate(req.io, targetUserId)
    ]);

    res.status(200).json({ message: 'Unfollowed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getFollowers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const currentUser = await User.findById(req.user._id).select('followers');
    const followerIds = currentUser?.followers || [];
    const total = followerIds.length;
    const paginatedIds = followerIds.slice(skip, skip + limit);

    const followerDocs = await User.find({ _id: { $in: paginatedIds } })
      .select('name username avatarUrl bio isOnline lastSeen')
      .sort({ createdAt: -1 });

    const followers = followerDocs.map(u => ({
      _id: u._id,
      name: u.name,
      username: u.username,
      avatarUrl: u.avatarUrl,
      bio: u.bio,
      isOnline: u.isOnline,
      lastSeen: u.lastSeen,
      followStatus: 'follows-you'
    }));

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
    res.status(500).json({ message: error.message });
  }
};

export const getFollowing = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const currentUser = await User.findById(req.user._id).select('following');
    const followingIds = currentUser?.following || [];
    const total = followingIds.length;
    const paginatedIds = followingIds.slice(skip, skip + limit);

    const followingDocs = await User.find({ _id: { $in: paginatedIds } })
      .select('name username avatarUrl bio isOnline lastSeen')
      .sort({ createdAt: -1 });

    const following = followingDocs.map(u => ({
      _id: u._id,
      name: u.name,
      username: u.username,
      avatarUrl: u.avatarUrl,
      bio: u.bio,
      isOnline: u.isOnline,
      lastSeen: u.lastSeen,
      followStatus: 'following'
    }));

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
    res.status(500).json({ message: error.message });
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
    res.status(500).json({ message: error.message });
  }
};

export const getFollowStatus = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    if (req.user._id.toString() === targetUserId) {
      return res.status(200).json({ status: 'self' });
    }

    const [currentUser, targetUser] = await Promise.all([
      User.findById(req.user._id).select('following followers'),
      User.findById(targetUserId).select('following followers')
    ]);

    if (!targetUser) {
      return res.status(200).json({ status: 'none' });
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
    res.status(500).json({ message: error.message });
  }
};
