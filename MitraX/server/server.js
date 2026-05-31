import express from 'express';
import http from 'http';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import followRoutes from './routes/followRoutes.js';
import conversationRoutes from './routes/conversationRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { initializeSocket, getIO } from './socket/socketHandler.js';

// Register models for migration
import './models/User.js';
import './models/FollowRequest.js';
import './models/Notification.js';

dotenv.config();

const app = express();

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:5174',
].filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

// Attach io to req
app.use((req, res, next) => {
  req.io = getIO();
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/follow', followRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);

// Health check
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatus = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: dbStatus[dbState] || 'unknown',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Root route
app.get('/', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatus = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  res.json({
    success: true,
    message: 'MitraX API is running',
    environment: process.env.NODE_ENV || 'development',
    database: dbStatus[dbState] || 'unknown',
    uptime: process.uptime()
  });
});

// 404 handler — unmatched routes
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

// Error Handling
app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode);
  res.json({
    success: false,
    message: err.message || 'Internal server error',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

const migrateFollowData = async () => {
  try {
    const db = mongoose.connection.db;
    if (!db) return;

    // Check if migration already ran
    const migrationFlag = await db.collection('_migrations').findOne({ name: 'follow_data_v1' });
    if (migrationFlag) return;

    // Drop stale index from old schema
    try {
      await db.collection('followrequests').dropIndex('sender_1_receiver_1');
      console.log('Dropped stale index: sender_1_receiver_1');
    } catch {
      // Index may not exist, ignore
    }

    // Migrate old accepted FollowRequests to User arrays
    const FollowRequest = mongoose.model('FollowRequest');
    const acceptedRequests = await FollowRequest.find({ status: 'accepted' });

    if (acceptedRequests.length > 0) {
      console.log(`Migrating ${acceptedRequests.length} accepted follow requests...`);
      for (const fr of acceptedRequests) {
        const fromId = fr.from;
        const toId = fr.to;

        await Promise.all([
          mongoose.model('User').findByIdAndUpdate(fromId, { $addToSet: { following: toId } }),
          mongoose.model('User').findByIdAndUpdate(toId, { $addToSet: { followers: fromId } })
        ]);
      }

      // Delete old accepted requests (no longer needed)
      await FollowRequest.deleteMany({ status: 'accepted' });
      console.log(`Migrated and cleaned up ${acceptedRequests.length} accepted follow requests`);
    }

    // Recalculate follow counts from actual array lengths
    const User = mongoose.model('User');
    const allUsers = await User.find({}).select('following followers followingCount followersCount');
    let recountCount = 0;
    for (const u of allUsers) {
      const actualFollowing = u.following?.length || 0;
      const actualFollowers = u.followers?.length || 0;
      if (u.followingCount !== actualFollowing || u.followersCount !== actualFollowers) {
        await User.findByIdAndUpdate(u._id, {
          followingCount: actualFollowing,
          followersCount: actualFollowers
        });
        recountCount++;
      }
    }
    if (recountCount > 0) {
      console.log(`Recalculated counts for ${recountCount} users`);
    }

    // Mark migration as done
    await db.collection('_migrations').insertOne({ name: 'follow_data_v1', ranAt: new Date() });
    console.log('Migration follow_data_v1 completed');
  } catch (error) {
    console.error('Migration error (non-fatal):', error.message);
  }
};

const recalculateAllCounts = async () => {
  try {
    const User = mongoose.model('User');
    const users = await User.find({}).select('following followers');
    const bulkOps = [];
    for (const u of users) {
      const fCount = u.following?.length || 0;
      const rCount = u.followers?.length || 0;
      bulkOps.push({
        updateOne: {
          filter: { _id: u._id },
          update: { $set: { followingCount: fCount, followersCount: rCount } }
        }
      });
    }
    if (bulkOps.length > 0) {
      await User.bulkWrite(bulkOps);
    }
    console.log(`Recalculated counts for ${bulkOps.length} users`);
  } catch (error) {
    console.error('recalculateAllCounts error (non-fatal):', error.message);
  }
};

connectDB().then(async () => {
  await migrateFollowData();
  await recalculateAllCounts();
  initializeSocket(server);
  server.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  });
});
