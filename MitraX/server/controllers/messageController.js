import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import cloudinary from '../config/cloudinary.js';
import streamifier from 'streamifier';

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

    const filter = { conversationId };
    if (cursor) {
      filter._id = { $lt: new mongoose.Types.ObjectId(cursor) };
    }

    const messages = await Message.find(filter)
      .sort({ _id: -1 })
      .limit(limit + 1)
      .populate({
        path: 'replyTo',
        select: 'content type mediaUrl senderId',
        populate: { path: 'senderId', select: 'name' }
      })
      .select('-deletedFor -deletedForEveryone');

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

    const messageData = {
      conversationId,
      senderId: req.user._id,
      type: 'text',
      content: content.trim()
    };
    if (replyTo) messageData.replyTo = replyTo;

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
        select: 'content type mediaUrl senderId',
        populate: { path: 'senderId', select: 'name' }
      })
      .select('-deletedFor -deletedForEveryone');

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

    let type = 'image';
    let resourceType = 'image';
    if (file.mimetype.startsWith('video/')) {
      type = 'video';
      resourceType = 'video';
    } else if (file.mimetype.startsWith('audio/')) {
      type = 'audio';
      resourceType = 'video';
    }

    const result = await uploadToCloudinary(file.buffer, resourceType);

    const mediaUrl = result.secure_url;
    const mediaPublicId = result.public_id;

    const messageData = {
      conversationId,
      senderId: req.user._id,
      type,
      content: req.body.caption || '',
      mediaUrl,
      mediaPublicId,
    };
    if (req.body.replyTo) messageData.replyTo = req.body.replyTo;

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
        select: 'content type mediaUrl senderId',
        populate: { path: 'senderId', select: 'name' }
      })
      .select('-deletedFor -deletedForEveryone');

    if (req.io) {
      const roomName = `conversation:${conversationId}`;
      req.io.to(roomName).emit('message:new', populatedMessage);
    }

    res.status(201).json(populatedMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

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

    const existingIndex = message.reactions.findIndex(
      r => r.userId.toString() === req.user._id.toString()
    );

    if (existingIndex > -1) {
      if (message.reactions[existingIndex].emoji === emoji) {
        message.reactions.splice(existingIndex, 1);
      } else {
        message.reactions[existingIndex].emoji = emoji;
      }
    } else {
      message.reactions.push({ userId: req.user._id, emoji });
    }

    await message.save();

    const populated = await Message.findById(message._id)
      .populate('senderId', 'name username avatarUrl')
      .populate('reactions.userId', 'name username avatarUrl')
      .populate({
        path: 'replyTo',
        select: 'content type mediaUrl senderId',
        populate: { path: 'senderId', select: 'name' }
      })
      .select('-deletedFor -deletedForEveryone');

    if (req.io) {
      const conversation = await Conversation.findById(message.conversationId);
      if (conversation) {
        const roomName = `conversation:${message.conversationId}`;
        req.io.to(roomName).emit('message:reacted', populated);
      }
    }

    res.status(200).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const messageId = req.params.messageId;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    await Message.findByIdAndUpdate(messageId, {
      $addToSet: { deletedFor: req.user._id }
    });

    if (req.io) {
      const roomName = `conversation:${message.conversationId}`;
      req.io.to(roomName).emit('message:deleted', {
        messageId,
        conversationId: message.conversationId,
        userId: req.user._id
      });
    }

    res.status(200).json({ message: 'Message deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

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

    const age = Date.now() - new Date(message.createdAt).getTime();
    if (age > 24 * 60 * 60 * 1000) {
      return res.status(400).json({ message: 'Can only delete messages within 24 hours' });
    }

    message.deletedForEveryone = true;
    await message.save();

    if (req.io) {
      const roomName = `conversation:${message.conversationId}`;
      req.io.to(roomName).emit('message:deleted-everyone', {
        messageId,
        conversationId: message.conversationId
      });
    }

    res.status(200).json({ message: 'Message deleted for everyone' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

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

    const targetConversation = await Conversation.findById(conversationId);
    if (!targetConversation) {
      return res.status(404).json({ message: 'Target conversation not found' });
    }
    if (!targetConversation.participants.some(p => p.equals(req.user._id))) {
      return res.status(403).json({ message: 'Not a participant in target conversation' });
    }

    const forwardedMessage = await Message.create({
      conversationId,
      senderId: req.user._id,
      type: original.type,
      content: original.content || '',
      mediaUrl: original.mediaUrl || '',
      mediaPublicId: original.mediaPublicId || '',
      forwardedFrom: original.senderId,
    });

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
      .populate({
        path: 'replyTo',
        select: 'content type mediaUrl senderId',
        populate: { path: 'senderId', select: 'name' }
      })
      .select('-deletedFor -deletedForEveryone');

    if (req.io) {
      const roomName = `conversation:${conversationId}`;
      req.io.to(roomName).emit('message:new', populated);
    }

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
