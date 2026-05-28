import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';

export const getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id
    }).populate({
      path: 'participants',
      select: 'name username avatarUrl isOnline lastSeen',
      match: { _id: { $ne: req.user._id } }
    }).populate({
      path: 'lastMessage',
      select: 'content type createdAt senderId'
    });

    const myFollowingSet = new Set((req.user.following || []).map(id => id.toString()));
    const myFollowersSet = new Set((req.user.followers || []).map(id => id.toString()));

    const result = conversations
      .map(conv => {
        const otherUser = conv.participants[0] || null;
        if (!otherUser) return null;

        const otherUserIdStr = otherUser._id.toString();
        const isMutual = myFollowingSet.has(otherUserIdStr) && myFollowersSet.has(otherUserIdStr);
        if (!isMutual) return null;

        const unreadCount = conv.unreadCounts?.get?.(req.user._id.toString()) || 0;
        const isPinned = (conv.pinnedBy || []).some(id => id.toString() === req.user._id.toString());
        const isMuted = (conv.mutedBy || []).some(id => id.toString() === req.user._id.toString());
        return {
          _id: conv._id,
          otherUser,
          lastMessage: conv.lastMessage,
          lastMessageAt: conv.lastMessageAt,
          unreadCount,
          isPinned,
          isMuted,
          disappearingDuration: conv.disappearingDuration || 0,
          createdAt: conv.createdAt
        };
      })
      .filter(Boolean);

    // Pinned chats sorted first, then by lastMessageAt / createdAt
    result.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      const aTime = a.lastMessageAt ? new Date(a.lastMessageAt) : new Date(a.createdAt);
      const bTime = b.lastMessageAt ? new Date(b.lastMessageAt) : new Date(b.createdAt);
      return bTime - aTime;
    });

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getOrCreateConversation = async (req, res) => {
  try {
    const targetUserId = req.params.userId;

    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({ message: 'Cannot create conversation with yourself' });
    }

    const [targetUser, currentUser] = await Promise.all([
      User.findById(targetUserId).select('following'),
      User.findById(req.user._id).select('following')
    ]);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const iFollowThem = (currentUser.following || []).some(f => f.toString() === targetUserId);
    const theyFollowMe = (targetUser.following || []).some(f => f.toString() === req.user._id.toString());

    if (!iFollowThem || !theyFollowMe) {
      return res.status(403).json({ message: 'You must be mutual followers to start a conversation' });
    }

    const participants = [req.user._id.toString(), targetUserId].sort();
    const [p1, p2] = participants.map(id => new mongoose.Types.ObjectId(id));

    // findOneAndUpdate with upsert prevents race condition duplicate conversations
    let conversation = await Conversation.findOneAndUpdate(
      { participants: { $all: [p1, p2], $size: 2 } },
      { $setOnInsert: {
          participants: [p1, p2],
          unreadCounts: new Map([[req.user._id.toString(), 0], [targetUserId, 0]])
        }
      },
      { upsert: true, new: true }
    ).populate({
      path: 'participants',
      select: 'name username avatarUrl isOnline lastSeen',
      match: { _id: { $ne: req.user._id } }
    });

    const otherUser = conversation.participants[0] || null;

    res.status(200).json({
      _id: conversation._id,
      otherUser,
      lastMessage: null,
      lastMessageAt: null,
      unreadCount: 0,
      disappearingDuration: conversation.disappearingDuration || 0,
      createdAt: conversation.createdAt
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (!conversation.participants.some(p => p.equals(req.user._id))) {
      return res.status(403).json({ message: 'Not a participant' });
    }

    conversation.unreadCounts.set(req.user._id.toString(), 0);
    await conversation.save();

    await Message.updateMany(
      {
        conversationId: conversation._id,
        senderId: { $ne: req.user._id },
        'readBy.userId': { $ne: req.user._id }
      },
      {
        $push: { readBy: { userId: req.user._id, readAt: new Date() } }
      }
    );

    if (req.io) {
      const otherUserId = conversation.participants.find(
        p => !p.equals(req.user._id)
      );
      if (otherUserId) {
        req.io.to(`user:${otherUserId}`).emit('message:read', {
          conversationId: conversation._id,
          readBy: req.user._id,
          readAt: new Date()
        });
      }
    }

    res.status(200).json({ message: 'Marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const togglePinConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }
    if (!conversation.participants.some(p => p.equals(req.user._id))) {
      return res.status(403).json({ message: 'Not authorized for this conversation' });
    }

    const pinnedBy = conversation.pinnedBy || [];
    const isPinned = pinnedBy.some(id => id.equals(req.user._id));

    if (isPinned) {
      conversation.pinnedBy = pinnedBy.filter(id => !id.equals(req.user._id));
    } else {
      conversation.pinnedBy = [...pinnedBy, req.user._id];
    }

    await conversation.save();
    res.status(200).json({
      message: isPinned ? 'Chat unpinned' : 'Chat pinned',
      pinned: !isPinned
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const toggleMuteConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }
    if (!conversation.participants.some(p => p.equals(req.user._id))) {
      return res.status(403).json({ message: 'Not authorized for this conversation' });
    }

    const mutedBy = conversation.mutedBy || [];
    const isMuted = mutedBy.some(id => id.equals(req.user._id));

    if (isMuted) {
      conversation.mutedBy = mutedBy.filter(id => !id.equals(req.user._id));
    } else {
      conversation.mutedBy = [...mutedBy, req.user._id];
    }

    await conversation.save();
    res.status(200).json({
      message: isMuted ? 'Mute notifications turned off' : 'Notifications muted',
      muted: !isMuted
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const setDisappearingDuration = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { duration } = req.body; // in seconds: 0, 86400 (24h), 604800 (7d), 7776000 (90d)

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }
    if (!conversation.participants.some(p => p.equals(req.user._id))) {
      return res.status(403).json({ message: 'Not authorized for this conversation' });
    }

    conversation.disappearingDuration = parseInt(duration) || 0;
    await conversation.save();

    // Create a special system message to notify participants in the thread
    let durationText = '';
    if (conversation.disappearingDuration === 86400) durationText = '24 hours';
    else if (conversation.disappearingDuration === 604800) durationText = '7 days';
    else if (conversation.disappearingDuration === 7776000) durationText = '90 days';

    const systemContent = conversation.disappearingDuration > 0
      ? `${req.user.name} turned on disappearing messages. New messages will disappear from this chat after ${durationText}.`
      : `${req.user.name} turned off disappearing messages.`;

    const systemMessage = await Message.create({
      conversationId,
      senderId: req.user._id,
      type: 'system',
      content: systemContent
    });

    conversation.lastMessage = systemMessage._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populatedSystem = await Message.findById(systemMessage._id)
      .populate('senderId', 'name username avatarUrl')
      .select('-deletedFor');

    if (req.io) {
      const roomName = `conversation:${conversationId}`;
      req.io.to(roomName).emit('message:new', populatedSystem);
      req.io.to(roomName).emit('conversation:updated', {
        conversationId,
        disappearingDuration: conversation.disappearingDuration,
        lastMessage: populatedSystem,
        lastMessageAt: conversation.lastMessageAt
      });
    }

    res.status(200).json({
      message: 'Disappearing messages setting updated',
      disappearingDuration: conversation.disappearingDuration,
      systemMessage: populatedSystem
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
