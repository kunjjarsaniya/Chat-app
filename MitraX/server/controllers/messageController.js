import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import cloudinary from '../config/cloudinary.js';
import streamifier from 'streamifier';

// Configurable time limits (in milliseconds)
const EDIT_TIME_LIMIT_MS = 15 * 60 * 1000;   // 15 minutes
const DELETE_TIME_LIMIT_MS = 24 * 60 * 60 * 1000; // 24 hours

const validateChatPermission = async (conversation, userId) => {
  const otherUserId = conversation.participants.find(p => !p.equals(userId));
  if (!otherUserId) return { allowed: true };

  const [currentUser, otherUser] = await Promise.all([
    User.findById(userId).select('following blockedUsers'),
    User.findById(otherUserId).select('following blockedUsers')
  ]);

  if (!currentUser || !otherUser) {
    return { allowed: false, status: 404, message: 'User not found' };
  }

  const isBlocked = (currentUser.blockedUsers || []).some(id => id.toString() === otherUserId.toString()) ||
                    (otherUser.blockedUsers || []).some(id => id.toString() === userId.toString());
  if (isBlocked) {
    return { allowed: false, status: 403, message: 'Action blocked due to block relationship' };
  }

  const iFollowThem = (currentUser.following || []).some(f => f.toString() === otherUserId.toString());
  const theyFollowMe = (otherUser.following || []).some(f => f.toString() === userId.toString());

  if (!iFollowThem || !theyFollowMe) {
    return { allowed: false, status: 403, message: 'Old Chat avaliable but dont send new chat', code: 'CHAT_DISABLED' };
  }

  return { allowed: true };
};

export const getMessages = async (req, res) => {
  try {
    const conversationId = req.params.conversationId;
    const { cursor, limit: queryLimit } = req.query;
    const limit = Math.min(parseInt(queryLimit) || 30, 100);

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (!conversation.participants.some(p => p.equals(req.user._id))) {
      return res.status(403).json({ message: 'Not a participant' });
    }

    const filter = {
      conversationId,
      // Server-side filter: exclude messages the current user deleted for themselves
      deletedFor: { $ne: req.user._id }
    };
    if (cursor) {
      filter._id = { $lt: new mongoose.Types.ObjectId(cursor) };
    }

    const messages = await Message.find(filter)
      .sort({ _id: -1 })
      .limit(limit + 1)
      .populate('senderId', 'name username avatarUrl')
      .populate({
        path: 'replyTo',
        select: 'content type mediaUrl senderId deletedForEveryone',
        populate: { path: 'senderId', select: 'name' }
      })
      .select('-deletedFor'); // Hide deletedFor array but KEEP deletedForEveryone

    const hasMore = messages.length > limit;
    if (hasMore) messages.pop();

    const nextCursor = messages.length > 0
      ? messages[messages.length - 1]._id.toString()
      : null;

    res.status(200).json({
      messages: messages.reverse(),
      hasMore,
      nextCursor
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const conversationId = req.params.conversationId;
    const { content, replyTo } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ message: 'Message content is required' });
    }

    if (content.length > 4096) {
      return res.status(400).json({ message: 'Message too long (max 4096 characters)' });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (!conversation.participants.some(p => p.equals(req.user._id))) {
      return res.status(403).json({ message: 'Not a participant' });
    }

    const permission = await validateChatPermission(conversation, req.user._id);
    if (!permission.allowed) {
      return res.status(permission.status).json({ message: permission.message, code: permission.code });
    }

    const messageData = {
      conversationId,
      senderId: req.user._id,
      type: 'text',
      content: content.trim()
    };
    if (replyTo) messageData.replyTo = replyTo;
    if (conversation.disappearingDuration > 0) {
      messageData.expiresAt = new Date(Date.now() + conversation.disappearingDuration * 1000);
    }

    const message = await Message.create(messageData);

    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();

    const otherUserId = conversation.participants.find(
      p => !p.equals(req.user._id)
    );
    if (otherUserId) {
      const currentCount = conversation.unreadCounts.get(otherUserId.toString()) || 0;
      conversation.unreadCounts.set(otherUserId.toString(), currentCount + 1);
    }

    await conversation.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('senderId', 'name username avatarUrl')
      .populate({
        path: 'replyTo',
        select: 'content type mediaUrl senderId deletedForEveryone',
        populate: { path: 'senderId', select: 'name' }
      })
      .select('-deletedFor');

    if (req.io) {
      const roomName = `conversation:${conversationId}`;
      req.io.to(roomName).emit('message:new', populatedMessage);
    }

    res.status(201).json(populatedMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const uploadToCloudinary = (buffer, resourceType) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: resourceType, folder: 'mitrax' },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(stream);
  });
};

export const sendMediaMessage = async (req, res) => {
  try {
    const conversationId = req.params.conversationId;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }
    if (!conversation.participants.some(p => p.equals(req.user._id))) {
      return res.status(403).json({ message: 'Not a participant' });
    }

    const permission = await validateChatPermission(conversation, req.user._id);
    if (!permission.allowed) {
      return res.status(permission.status).json({ message: permission.message, code: permission.code });
    }

    let type = 'file';
    let resourceType = 'raw';
    if (file.mimetype.startsWith('image/')) {
      type = 'image';
      resourceType = 'image';
    } else if (file.mimetype.startsWith('video/')) {
      type = 'video';
      resourceType = 'video';
    } else if (file.mimetype.startsWith('audio/')) {
      type = 'audio';
      resourceType = 'video';
    }

    const result = await uploadToCloudinary(file.buffer, resourceType);

    const mediaUrl = result.secure_url;
    const mediaPublicId = result.public_id;
    const originalName = file.originalname;

    const messageData = {
      conversationId,
      senderId: req.user._id,
      type,
      content: req.body.caption || (type === 'file' ? originalName : ''),
      mediaUrl,
      mediaPublicId,
    };
    if (req.body.replyTo) messageData.replyTo = req.body.replyTo;
    if (conversation.disappearingDuration > 0) {
      messageData.expiresAt = new Date(Date.now() + conversation.disappearingDuration * 1000);
    }

    const message = await Message.create(messageData);

    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();

    const otherUserId = conversation.participants.find(
      p => !p.equals(req.user._id)
    );
    if (otherUserId) {
      const currentCount = conversation.unreadCounts.get(otherUserId.toString()) || 0;
      conversation.unreadCounts.set(otherUserId.toString(), currentCount + 1);
    }
    await conversation.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('senderId', 'name username avatarUrl')
      .populate({
        path: 'replyTo',
        select: 'content type mediaUrl senderId deletedForEveryone',
        populate: { path: 'senderId', select: 'name' }
      })
      .select('-deletedFor');

    if (req.io) {
      const roomName = `conversation:${conversationId}`;
      req.io.to(roomName).emit('message:new', populatedMessage);
    }

    res.status(201).json(populatedMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── EDIT MESSAGE ────────────────────────────────────────────────
export const editMessage = async (req, res) => {
  try {
    const messageId = req.params.messageId;
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ message: 'Message content is required' });
    }

    if (content.length > 4096) {
      return res.status(400).json({ message: 'Message too long (max 4096 characters)' });
    }

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Only the sender can edit
    if (message.senderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not your message' });
    }

    // Cannot edit deleted messages
    if (message.deletedForEveryone) {
      return res.status(400).json({ message: 'Cannot edit a deleted message' });
    }

    // Only text messages can be edited
    if (message.type !== 'text') {
      return res.status(400).json({ message: 'Only text messages can be edited' });
    }

    // Enforce time window
    const age = Date.now() - new Date(message.createdAt).getTime();
    if (age > EDIT_TIME_LIMIT_MS) {
      return res.status(400).json({ message: 'Edit time window has expired (15 minutes)' });
    }

    // Atomic update with version check for race condition safety
    const updated = await Message.findOneAndUpdate(
      { _id: messageId, senderId: req.user._id, deletedForEveryone: false },
      { $set: { content: content.trim(), editedAt: new Date() } },
      { new: true }
    )
      .populate('senderId', 'name username avatarUrl')
      .populate({
        path: 'replyTo',
        select: 'content type mediaUrl senderId deletedForEveryone',
        populate: { path: 'senderId', select: 'name' }
      })
      .select('-deletedFor');

    if (!updated) {
      return res.status(409).json({ message: 'Message could not be updated (conflict)' });
    }

    if (req.io) {
      const roomName = `conversation:${message.conversationId}`;
      req.io.to(roomName).emit('message:edited', {
        messageId: updated._id,
        conversationId: message.conversationId,
        content: updated.content,
        editedAt: updated.editedAt
      });
    }

    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── REACT TO MESSAGE ────────────────────────────────────────────
export const reactToMessage = async (req, res) => {
  try {
    const messageId = req.params.messageId;
    const { emoji } = req.body;

    if (!emoji) {
      return res.status(400).json({ message: 'Emoji is required' });
    }

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Block reacting to deleted messages
    if (message.deletedForEveryone) {
      return res.status(400).json({ message: 'Cannot react to a deleted message' });
    }

    const existingIndex = message.reactions.findIndex(
      r => r.userId.toString() === req.user._id.toString()
    );

    let action = 'added';
    if (existingIndex > -1) {
      if (message.reactions[existingIndex].emoji === emoji) {
        message.reactions.splice(existingIndex, 1);
        action = 'removed';
      } else {
        message.reactions[existingIndex].emoji = emoji;
        message.reactions[existingIndex].reactedAt = new Date();
        action = 'updated';
      }
    } else {
      message.reactions.push({ userId: req.user._id, emoji, reactedAt: new Date() });
    }

    await message.save();

    // Emit a lightweight reaction event (not the full message)
    if (req.io) {
      const conversation = await Conversation.findById(message.conversationId);
      if (conversation) {
        const roomName = `conversation:${message.conversationId}`;
        req.io.to(roomName).emit('message:reacted', {
          messageId: message._id,
          conversationId: message.conversationId,
          userId: req.user._id,
          emoji: action === 'removed' ? null : emoji,
          action,
          reactions: message.reactions
        });
      }
    }

    // Return the full populated message for the HTTP caller
    const populated = await Message.findById(message._id)
      .populate('senderId', 'name username avatarUrl')
      .populate('reactions.userId', 'name username avatarUrl')
      .populate({
        path: 'replyTo',
        select: 'content type mediaUrl senderId deletedForEveryone',
        populate: { path: 'senderId', select: 'name' }
      })
      .select('-deletedFor');

    res.status(200).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── DELETE FOR ME ───────────────────────────────────────────────
export const deleteMessage = async (req, res) => {
  try {
    const messageId = req.params.messageId;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Verify user is a participant of this conversation
    const conversation = await Conversation.findById(message.conversationId);
    if (!conversation || !conversation.participants.some(p => p.equals(req.user._id))) {
      return res.status(403).json({ message: 'Not a participant' });
    }

    await Message.findByIdAndUpdate(messageId, {
      $addToSet: { deletedFor: req.user._id }
    });

    // Emit ONLY to the deleting user's personal room so other users are unaffected
    if (req.io) {
      req.io.to(`user:${req.user._id}`).emit('message:deleted', {
        messageId,
        conversationId: message.conversationId.toString(),
        userId: req.user._id.toString()
      });
    }

    res.status(200).json({ message: 'Message deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── DELETE FOR EVERYONE ─────────────────────────────────────────
export const deleteMessageForEveryone = async (req, res) => {
  try {
    const messageId = req.params.messageId;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    if (message.senderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not your message' });
    }

    // Idempotency guard: prevent re-deleting
    if (message.deletedForEveryone) {
      return res.status(400).json({ message: 'Message already deleted for everyone' });
    }

    // Time limit enforcement
    const age = Date.now() - new Date(message.createdAt).getTime();
    if (age > DELETE_TIME_LIMIT_MS) {
      return res.status(400).json({ message: 'Can only delete messages within 24 hours' });
    }

    // Clean up media from Cloudinary if present
    if (message.mediaPublicId) {
      try {
        const resourceType = message.type === 'image' ? 'image'
          : (message.type === 'video' || message.type === 'audio') ? 'video'
          : 'raw';
        await cloudinary.uploader.destroy(message.mediaPublicId, { resource_type: resourceType });
      } catch {
        // Non-fatal: media cleanup failure shouldn't block deletion
      }
    }

    // Actually clear the content in DB (soft delete with content wipe)
    message.deletedForEveryone = true;
    message.content = '';
    message.mediaUrl = '';
    message.mediaPublicId = '';
    message.thumbnail = '';
    message.type = 'text';
    message.reactions = [];
    message.editedAt = null;
    await message.save();

    if (req.io) {
      const roomName = `conversation:${message.conversationId}`;
      req.io.to(roomName).emit('message:deleted-everyone', {
        messageId,
        conversationId: message.conversationId.toString()
      });
    }

    res.status(200).json({ message: 'Message deleted for everyone' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── FORWARD MESSAGE ─────────────────────────────────────────────
export const forwardMessage = async (req, res) => {
  try {
    const messageId = req.params.messageId;
    const { conversationId } = req.body;

    if (!conversationId) {
      return res.status(400).json({ message: 'Target conversationId is required' });
    }

    const original = await Message.findById(messageId);
    if (!original) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Cannot forward deleted messages
    if (original.deletedForEveryone) {
      return res.status(400).json({ message: 'Cannot forward a deleted message' });
    }

    const targetConversation = await Conversation.findById(conversationId);
    if (!targetConversation) {
      return res.status(404).json({ message: 'Target conversation not found' });
    }
    if (!targetConversation.participants.some(p => p.equals(req.user._id))) {
      return res.status(403).json({ message: 'Not a participant in target conversation' });
    }

    const permission = await validateChatPermission(targetConversation, req.user._id);
    if (!permission.allowed) {
      return res.status(permission.status).json({ message: permission.message, code: permission.code });
    }

    const messageData = {
      conversationId,
      senderId: req.user._id,
      type: original.type,
      content: original.content || '',
      mediaUrl: original.mediaUrl || '',
      mediaPublicId: '', // Don't link to original's cloudinary asset
      forwardedFrom: original.senderId,
      isForwarded: true
    };
    if (targetConversation.disappearingDuration > 0) {
      messageData.expiresAt = new Date(Date.now() + targetConversation.disappearingDuration * 1000);
    }

    const forwardedMessage = await Message.create(messageData);

    targetConversation.lastMessage = forwardedMessage._id;
    targetConversation.lastMessageAt = new Date();

    const otherUserId = targetConversation.participants.find(
      p => !p.equals(req.user._id)
    );
    if (otherUserId) {
      const currentCount = targetConversation.unreadCounts.get(otherUserId.toString()) || 0;
      targetConversation.unreadCounts.set(otherUserId.toString(), currentCount + 1);
    }
    await targetConversation.save();

    const populated = await Message.findById(forwardedMessage._id)
      .populate('senderId', 'name username avatarUrl')
      .populate('forwardedFrom', 'name username avatarUrl')
      .select('-deletedFor');

    if (req.io) {
      const roomName = `conversation:${conversationId}`;
      req.io.to(roomName).emit('message:new', populated);
    }

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
