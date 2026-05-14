import express from 'express';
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
  getFollowStatus
} from '../controllers/followController.js';

const router = express.Router();

router.get('/search', protect, searchUsers);
router.post('/request/:userId', protect, sendFollowRequest);
router.delete('/request/:userId', protect, cancelFollowRequest);
router.post('/accept/:requestId', protect, acceptFollowRequest);
router.post('/decline/:requestId', protect, declineFollowRequest);
router.delete('/remove/:userId', protect, removeFollower);
router.delete('/unfollow/:userId', protect, unfollowUser);
router.get('/followers', protect, getFollowers);
router.get('/following', protect, getFollowing);
router.get('/pending', protect, getPendingRequests);
router.get('/status/:userId', protect, getFollowStatus);

export default router;
