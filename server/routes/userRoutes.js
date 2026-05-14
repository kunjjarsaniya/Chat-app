const express = require('express');
const { protectRoute } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

// Modular Controllers
const authController = require('../controllers/auth/authController');
const otpController = require('../controllers/auth/otpController');
const profileController = require('../controllers/user/profileController');
const searchController = require('../controllers/user/searchController');
const { forgotPassword, verifyOtp, resetPassword } = require('../controllers/passwordController');

const router = express.Router();

// ── Public Auth Routes ───────────────────────────────────────
router.post('/signup', validate('signup'), authController.signupController);
router.post('/login', validate('login'), authController.loginController);
router.post('/google', authController.googleAuthController);
router.post('/refresh-token', authController.refreshTokenController);
router.post('/logout', authController.logoutController);

// ── Verification & OTP ───────────────────────────────────────
router.post('/verify-email', validate('verifyOtp'), otpController.verifyOtp);
router.post('/resend-otp', validate('sendOtp'), otpController.sendOtp);

// ── Password Recovery ────────────────────────────────────────
router.post('/forgot-password', validate('sendOtp'), forgotPassword);
router.post('/verify-reset-otp', validate('verifyOtp'), verifyOtp);
router.post('/reset-password', validate('resetPassword'), resetPassword);

// ── Protected User Routes ────────────────────────────────────
router.use(protectRoute);

router.get('/check-auth', authController.checkAuthController);
router.get('/search', searchController.searchUsers);
router.get('/suggested', searchController.getSuggestedUsers);

router.put('/profile', validate('updateProfile'), profileController.updateProfile);
router.post('/block', profileController.toggleBlockUser);
router.get('/blocked', profileController.getBlockedUsers);
router.post('/push-subscribe', profileController.pushSubscribe);

module.exports = router;
