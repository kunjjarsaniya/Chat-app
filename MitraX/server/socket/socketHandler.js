import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Message from '../models/Message.js';

let io = null;
// Per-user multiple socket IDs track karva (multi-tab support)
const onlineUsers = new Map(); // userId → Set<socketId>

export const initializeSocket = (server) => {
  const allowedOrigins = [
    process.env.CLIENT_URL,
    'http://localhost:5173',
    'http://localhost:5174',
  ].filter(Boolean);

  io = new Server(server, {
    cors: {
      origin: (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
        cb(null, true);
      },
      credentials: true
    }
  });

  io.use(async (socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie;
      if (!cookieHeader) {
        return next(new Error('No cookie provided'));
      }

      const cookies = Object.fromEntries(
        cookieHeader.split(';').map(c => c.trim().split('=')).map(([k, v]) => [k, decodeURIComponent(v)])
      );

      const token = cookies.jwt;
      if (!token) {
        return next(new Error('No JWT token found in cookie'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('-passwordHash');
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user._id.toString();

    // Multi-tab: track all socket IDs per user
    if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
    onlineUsers.get(userId).add(socket.id);

    await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });

    socket.join(`user:${userId}`);
    socket.broadcast.emit('user:online', { userId });

    socket.on('disconnect', async () => {
      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          // Only mark offline when ALL tabs/devices disconnect
          onlineUsers.delete(userId);
          const now = new Date();
          await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen: now });
          socket.broadcast.emit('user:offline', { userId, lastSeen: now });
        }
      }
    });

    socket.on('join-conversations', async (conversationIds) => {
      if (!Array.isArray(conversationIds)) return;

      for (const id of conversationIds) {
        socket.join(`conversation:${id}`);

        const result = await Message.updateMany(
          {
            conversationId: id,
            senderId: { $ne: userId },
            'deliveredTo.userId': { $ne: new mongoose.Types.ObjectId(userId) }
          },
          {
            $push: { deliveredTo: { userId: new mongoose.Types.ObjectId(userId), deliveredAt: new Date() } }
          }
        );

        if (result.modifiedCount > 0) {
          socket.to(`conversation:${id}`).emit('message:delivered', {
            conversationId: id,
            userId
          });
        }
      }
    });

    socket.on('typing:start', (data) => {
      const { conversationId } = data;
      if (conversationId) {
        socket.to(`conversation:${conversationId}`).emit('typing:start', {
          conversationId,
          userId,
          username: socket.user.username
        });
      }
    });

    socket.on('typing:stop', (data) => {
      const { conversationId } = data;
      if (conversationId) {
        socket.to(`conversation:${conversationId}`).emit('typing:stop', {
          conversationId,
          userId
        });
      }
    });


  });

  return io;
};

export const getIO = () => io;

export const getOnlineUsers = () => onlineUsers;
