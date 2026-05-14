import express from 'express';
import { registerUser, loginUser, logoutUser, getUserProfile, googleAuth, forgotPassword, resetPassword, sendSignupOTP } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/send-signup-otp', sendSignupOTP);
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/google', googleAuth);
router.post('/logout', logoutUser);
router.get('/me', protect, getUserProfile);

router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

export default router;
