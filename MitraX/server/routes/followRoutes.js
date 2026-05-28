import express from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { protect } from '../middleware/authMiddleware.js';
import {
  searchUsers,
  sendFollowRequest,
  cancelFollowRequest,
  acceptFollowRequest,
  declineFollowRequest,
  removeFollower,
  unfollowUser,
  getFollowers,
  getFollowing,
  getPendingRequests,
  getFollowStatus,
  syncFollowCounts,
  blockUser,
  unblockUser,
  getBlockedUsers
} from '../controllers/followController.js';

const router = express.Router();

const followLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 50,
  message: { message: 'Too many follow actions, try again later' }
});

const validateObjectId = (req, res, next) => {
  const id = req.params.userId || req.params.requestId;
  if (id && !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: 'Invalid ID format' });
  }
  next();
};

router.get('/search', protect, searchUsers);
router.post('/request/:userId', protect, validateObjectId, followLimiter, sendFollowRequest);
router.delete('/request/:userId', protect, validateObjectId, followLimiter, cancelFollowRequest);
router.post('/accept/:requestId', protect, validateObjectId, followLimiter, acceptFollowRequest);
router.post('/decline/:requestId', protect, validateObjectId, followLimiter, declineFollowRequest);
router.delete('/remove/:userId', protect, validateObjectId, followLimiter, removeFollower);
router.delete('/unfollow/:userId', protect, validateObjectId, followLimiter, unfollowUser);
router.post('/sync-counts', protect, syncFollowCounts);
router.get('/followers', protect, getFollowers);
router.get('/following', protect, getFollowing);
router.get('/pending', protect, getPendingRequests);
router.get('/status/:userId', protect, validateObjectId, getFollowStatus);
router.post('/block/:userId', protect, validateObjectId, followLimiter, blockUser);
router.post('/unblock/:userId', protect, validateObjectId, followLimiter, unblockUser);
router.get('/blocked', protect, getBlockedUsers);

export default router;
