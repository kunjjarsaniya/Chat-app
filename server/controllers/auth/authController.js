// ============================================================
// controllers/auth/authController.js
// Handles Signup, Login, Google Auth, Logout, Refresh Token
// ============================================================
const bcrypt = require('bcrypt');
const User = require('../../models/User');
const { 
    signAuthToken, 
    signRefreshToken, 
    verifyRefreshToken, 
    setAuthCookie, 
    clearAuthCookie, 
    sanitizeUser,
    normalizeEmail,
    normalizeText
} = require('../../lib/utils');
const { generateOtp, hashOtp, getOtpExpiry } = require('../../lib/otp');
const { sendOtpEmail } = require('../../lib/mailer');
const { verifyGoogleIdToken } = require('../../lib/googleAuth');
const { catchAsync, AppError } = require('../../middleware/errorHandler');
const { success } = require('../../utils/response');

const respondWithSession = async (res, statusCode, message, user) => {
    const token = signAuthToken(user._id);
    const refreshToken = signRefreshToken(user._id);

    // Save hashed refresh token to DB for revocation/rotation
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
    }, message, statusCode);
};

exports.signupController = catchAsync(async (req, res) => {
    const { fullName, email, password, username, bio } = req.body;

    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
        throw new AppError(
            existingUser.email === email 
                ? 'Email already registered' 
                : 'Username already taken', 
            409
        );
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    const otp = generateOtp();
    const hashedOtp = await hashOtp(otp);

    const newUser = await User.create({
        username,
        fullName,
        email,
        password: hashedPassword,
        bio: bio || `Hey, I'm ${fullName} on MitraX.`,
        authProvider: 'local',
        emailOtp: hashedOtp,
        otpExpiry: getOtpExpiry(),
    });

    try {
        await sendOtpEmail(email, otp);
    } catch (mailError) {
        console.error('Failed to send verification OTP:', mailError);
    }

    return success(res, { 
        userId: newUser._id, 
        email: newUser.email 
    }, 'Account created. Please verify your email.', 201);
});

exports.loginController = catchAsync(async (req, res) => {
    const { email, password } = req.body;
    const normalizedEmail = normalizeEmail(email);

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user || !user.password) {
        throw new AppError('Invalid email or password', 401);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new AppError('Invalid email or password', 401);

    if (!user.emailVerified) {
        return res.status(403).json({
            success: false,
            message: 'Please verify your email first',
            needsVerification: true,
            email: user.email
        });
    }

    return respondWithSession(res, 200, 'Login successful', user);
});

exports.googleAuthController = catchAsync(async (req, res) => {
    const { credential } = req.body;
    if (!credential) throw new AppError('Google credential required', 400);

    const payload = await verifyGoogleIdToken(credential, process.env.GOOGLE_CLIENT_ID);
    const email = normalizeEmail(payload.email);
    let user = await User.findOne({ email });

    if (!user) {
        // Create new user from Google
        const baseUsername = (payload.name || email.split('@')[0]).toLowerCase().replace(/[^a-z0-9_]/g, '');
        let username = baseUsername;
        let counter = 1;
        while (await User.findOne({ username })) {
            username = `${baseUsername}${counter++}`;
        }

        user = await User.create({
            username,
            fullName: normalizeText(payload.name) || email.split('@')[0],
            email,
            googleId: payload.sub,
            authProvider: 'google',
            profilePic: payload.picture || '',
            emailVerified: true, // Google emails are pre-verified
            bio: `Hey, I'm ${payload.name} on MitraX.`,
        });
    } else {
        // Update existing user
        if (user.googleId && user.googleId !== payload.sub) {
            throw new AppError('Email linked to another Google account', 409);
        }
        
        const updates = {};
        if (!user.googleId) updates.googleId = payload.sub;
        if (user.authProvider === 'local') updates.authProvider = 'hybrid';
        if (!user.profilePic && payload.picture) updates.profilePic = payload.picture;
        
        if (Object.keys(updates).length > 0) {
            user = await User.findByIdAndUpdate(user._id, updates, { new: true });
        }
    }

    return respondWithSession(res, 200, 'Google sign-in successful', user);
});

exports.refreshTokenController = catchAsync(async (req, res) => {
    const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
    if (!refreshToken) throw new AppError('Refresh token required', 401);

    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) throw new AppError('Invalid or expired refresh token', 401);

    const user = await User.findById(decoded.userId).select('+refreshToken');
    if (!user || !user.refreshToken) throw new AppError('Token revoked', 401);

    const isMatch = await bcrypt.compare(refreshToken, user.refreshToken);
    if (!isMatch) throw new AppError('Invalid refresh token', 401);

    return respondWithSession(res, 200, 'Token refreshed', user);
});

exports.logoutController = (req, res) => {
    clearAuthCookie(res);
    res.clearCookie('refreshToken');
    return success(res, {}, 'Logged out successfully');
};

exports.checkAuthController = (req, res) => {
    return success(res, { user: sanitizeUser(req.user) });
};
