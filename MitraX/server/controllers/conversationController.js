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
    }).sort({ lastMessageAt: -1, createdAt: -1 });

    const result = conversations.map(conv => {
      const otherUser = conv.participants[0] || null;
      const unreadCount = conv.unreadCounts?.get?.(req.user._id.toString()) || 0;
      return {
        _id: conv._id,
        otherUser,
        lastMessage: conv.lastMessage,
        lastMessageAt: conv.lastMessageAt,
        unreadCount,
        createdAt: conv.createdAt
      };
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

    let conversation = await Conversation.findOne({
      participants: { $all: [p1, p2], $size: 2 }
    }).populate({
      path: 'participants',
      select: 'name username avatarUrl isOnline lastSeen',
      match: { _id: { $ne: req.user._id } }
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [p1, p2],
        unreadCounts: new Map([[req.user._id.toString(), 0], [targetUserId, 0]])
      });
      conversation = await conversation.populate({
        path: 'participants',
        select: 'name username avatarUrl isOnline lastSeen',
        match: { _id: { $ne: req.user._id } }
      });
    }

    const otherUser = conversation.participants[0] || null;

    res.status(200).json({
      _id: conversation._id,
      otherUser,
      lastMessage: null,
      lastMessageAt: null,
      unreadCount: 0,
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
