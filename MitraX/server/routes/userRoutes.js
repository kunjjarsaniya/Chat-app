import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { uploadAvatar } from '../middleware/upload.js';
import {
  getMyProfile,
  updateProfile,
  getUserByUsername,
  checkUsernameAvailability,
  searchUsers,
  deleteAccount
} from '../controllers/userController.js';

const router = express.Router();

router.get('/me', protect, getMyProfile);
router.put('/me', protect, uploadAvatar.single('avatar'), updateProfile);
router.delete('/me', protect, deleteAccount);
router.get('/check-username/:username', checkUsernameAvailability);
router.get('/search', protect, searchUsers);
router.get('/:username', protect, getUserByUsername);

export default router;
