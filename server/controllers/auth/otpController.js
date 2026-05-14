// ============================================================
// controllers/auth/otpController.js
// Handles OTP Sending and Verification
// ============================================================
const User = require('../../models/User');
const { generateOtp, hashOtp, verifyOtp: verifyOtpHash, getOtpExpiry, isOtpExpired } = require('../../lib/otp');
const { sendOtpEmail } = require('../../lib/mailer');
const { signAuthToken, signRefreshToken, setAuthCookie, sanitizeUser } = require('../../lib/utils');
const bcrypt = require('bcrypt');
const { catchAsync, AppError } = require('../../middleware/errorHandler');
const { success } = require('../../utils/response');

exports.sendOtp = catchAsync(async (req, res) => {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) throw new AppError('User not found', 404);

    const otp = generateOtp();
    const hashedOtp = await hashOtp(otp);

    user.emailOtp = hashedOtp;
    user.otpExpiry = getOtpExpiry();
    await user.save();

    await sendOtpEmail(email, otp);

    return success(res, {}, 'OTP sent to email');
});

exports.verifyOtp = catchAsync(async (req, res) => {
    const { email, otp } = req.body;
    const user = await User.findOne({ email }).select('+emailOtp +otpExpiry');

    if (!user) throw new AppError('User not found', 404);
    if (!user.emailOtp || isOtpExpired(user.otpExpiry)) {
        throw new AppError('OTP expired or invalid', 400);
    }

    const isValid = await verifyOtpHash(otp, user.emailOtp);
    if (!isValid) throw new AppError('Invalid OTP', 400);

    user.emailVerified = true;
    user.emailOtp = null;
    user.otpExpiry = null;
    await user.save();

    // After verification, we usually log them in
    const token = signAuthToken(user._id);
    const refreshToken = signRefreshToken(user._id);
    
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await User.findByIdAndUpdate(user._id, { refreshToken: hashedRefreshToken });

    setAuthCookie(res, token);
    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return success(res, {
        user: sanitizeUser(user),
        accessToken: token,
        refreshToken: refreshToken
    }, 'Email verified successfully');
});
