import User from '../models/User.js';
import FollowRequest from '../models/FollowRequest.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Notification from '../models/Notification.js';
import mongoose from 'mongoose';
import cloudinary from '../config/cloudinary.js';
import { generateToken } from './authController.js';

export const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, bio, username } = req.body;

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ message: 'Name cannot be empty' });
      }
      user.name = name.trim();
    }

    if (bio !== undefined) {
      if (bio.length > 150) {
        return res.status(400).json({ message: 'Bio must be 150 characters or less' });
      }
      user.bio = bio;
    }

    if (username !== undefined && username !== user.username) {
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      if (user.lastUsernameChange && user.lastUsernameChange.getTime() > thirtyDaysAgo) {
        const daysRemaining = Math.ceil((user.lastUsernameChange.getTime() + 30 * 24 * 60 * 60 * 1000 - Date.now()) / (24 * 60 * 60 * 1000));
        return res.status(400).json({
          message: `You can change your username again in ${daysRemaining} day${daysRemaining > 1 ? 's' : ''}`,
          daysRemaining
        });
      }

      const trimmed = username.trim();
      if (trimmed.length < 3 || trimmed.length > 20) {
        return res.status(400).json({ message: 'Username must be between 3 and 20 characters' });
      }

      const existing = await User.findOne({ username: trimmed });
      if (existing) {
        return res.status(400).json({ message: 'Username is already taken' });
      }

      user.username = trimmed;
      user.lastUsernameChange = new Date();
    }

    if (req.file) {
      const b64 = Buffer.from(req.file.buffer).toString('base64');
      const dataURI = `data:${req.file.mimetype};base64,${b64}`;

      const result = await cloudinary.uploader.upload(dataURI, {
        folder: 'mitrax/avatars',
        transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }]
      });

      user.avatarUrl = result.secure_url;
    }

    const updatedUser = await user.save();

    res.status(200).json({
      _id: updatedUser._id,
      name: updatedUser.name,
      username: updatedUser.username,
      email: updatedUser.email,
      avatarUrl: updatedUser.avatarUrl,
      bio: updatedUser.bio,
      followersCount: updatedUser.followersCount,
      followingCount: updatedUser.followingCount,
      isOnline: updatedUser.isOnline,
      lastSeen: updatedUser.lastSeen,
      lastUsernameChange: updatedUser.lastUsernameChange,
      createdAt: updatedUser.createdAt,
    });
  } catch (error) {
    if (error.message === 'Only image files (JPEG, PNG, GIF, WebP) are allowed') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

export const getUserByUsername = async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username }).select('name username avatarUrl bio followersCount followingCount isOnline lastSeen createdAt following blockedUsers');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isSelf = req.user._id.toString() === user._id.toString();

    if (!isSelf) {
      const isBlocked = (user.blockedUsers || []).some(id => id.toString() === req.user._id.toString()) ||
                        (req.user.blockedUsers || []).some(id => id.toString() === user._id.toString());
      if (isBlocked) {
        return res.status(404).json({ message: 'User not found' });
      }
    }

    let isMutual = false;
    if (!isSelf) {
      const currentUser = await User.findById(req.user._id).select('following');
      const iFollowThem = (currentUser.following || []).some(f => f.toString() === user._id.toString());
      const theyFollowMe = (user.following || []).some(f => f.toString() === req.user._id.toString());
      isMutual = iFollowThem && theyFollowMe;
    }

    const result = {
      _id: user._id,
      name: user.name,
      username: user.username,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      createdAt: user.createdAt,
    };

    if (isSelf || isMutual) {
      result.isOnline = user.isOnline;
      result.lastSeen = user.lastSeen;
      result.followersCount = user.followersCount;
      result.followingCount = user.followingCount;
    }

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const checkUsernameAvailability = async (req, res) => {
  try {
    const { username } = req.params;
    if (!username || username.length < 3) {
      return res.status(200).json({ available: false });
    }
    const existing = await User.findOne({ username });
    res.status(200).json({ available: !existing });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 1) {
      return res.status(200).json([]);
    }

    const trimmed = q.trim();
    const blockedByMe = req.user.blockedUsers || [];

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
        { _id: { $nin: blockedByMe } },
        { blockedUsers: { $ne: req.user._id } }
      ]
    }).select('name username avatarUrl bio followersCount followingCount isOnline lastSeen')
      .limit(20);

    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const withTransaction = async (operations) => {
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

export const deleteAccount = async (req, res) => {
  const userId = req.user._id;

  try {
    try {
      await withTransaction(async (session) => {
        // 1. Remove from followers/following
        const followers = await User.find({ following: userId }).session(session);
        for (const u of followers) {
          u.following = u.following.filter(id => id.toString() !== userId.toString());
          u.followingCount = Math.max(0, u.following.length);
          await u.save({ session });
        }

        const following = await User.find({ followers: userId }).session(session);
        for (const u of following) {
          u.followers = u.followers.filter(id => id.toString() !== userId.toString());
          u.followersCount = Math.max(0, u.followers.length);
          await u.save({ session });
        }

        // 2. Delete conversations
        const conversations = await Conversation.find({ participants: userId });
        const convIds = conversations.map(c => c._id);
        await Conversation.deleteMany({ _id: { $in: convIds } }, { session });
        await Message.deleteMany({ conversationId: { $in: convIds } }, { session });

        // 3. Delete follow requests
        await FollowRequest.deleteMany({
          $or: [{ from: userId }, { to: userId }]
        }, { session });

        // 4. Delete notifications
        await Notification.deleteMany({
          $or: [{ recipientId: userId }, { fromUserId: userId }]
        }, { session });

        // 5. Delete user
        await User.findByIdAndDelete(userId, { session });
      });
    } catch (txError) {
      // Fallback: non-transactional deletion
      const followers = await User.find({ following: userId });
      for (const u of followers) {
        u.following = u.following.filter(id => id.toString() !== userId.toString());
        u.followingCount = Math.max(0, u.following.length);
        await u.save();
      }

      const following = await User.find({ followers: userId });
      for (const u of following) {
        u.followers = u.followers.filter(id => id.toString() !== userId.toString());
        u.followersCount = Math.max(0, u.followers.length);
        await u.save();
      }

      const conversations = await Conversation.find({ participants: userId });
      const convIds = conversations.map(c => c._id);
      await Conversation.deleteMany({ _id: { $in: convIds } });
      await Message.deleteMany({ conversationId: { $in: convIds } });

      await FollowRequest.deleteMany({
        $or: [{ from: userId }, { to: userId }]
      });

      await Notification.deleteMany({
        $or: [{ recipientId: userId }, { fromUserId: userId }]
      });

      await User.findByIdAndDelete(userId);
    }

    res.clearCookie('jwt');
    res.status(200).json({ message: 'Account deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
