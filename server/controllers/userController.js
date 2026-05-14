const bcrypt = require('bcrypt');
const User = require('../models/User');
const FollowRequest = require('../models/FollowRequest');
const { cloudinary } = require('../lib/cloudinary');
const { verifyGoogleIdToken } = require('../lib/googleAuth');
const {
    clearAuthCookie,
    normalizeEmail,
    normalizeText,
    sanitizeUser,
    setAuthCookie,
    signAuthToken,
    signRefreshToken,
    verifyRefreshToken,
    validateEmail,
    validatePassword,
} = require('../lib/utils');
const { generateOtp, hashOtp, verifyOtp: verifyOtpHash, getOtpExpiry, isOtpExpired } = require('../lib/otp');
const { sendOtpEmail } = require('../lib/mailer');

const buildDefaultBio = (fullName) => `Hey, I'm ${fullName} on Gappa.`;

const respondWithSession = async (res, statusCode, message, user) => {
    const token = signAuthToken(user._id);
    const refreshToken = signRefreshToken(user._id);

    // Save hashed refresh token to DB
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await User.findByIdAndUpdate(user._id, { refreshToken: hashedRefreshToken });

    setAuthCookie(res, token);
    // Optionally set refresh token in a long-lived cookie if preferred, 
    // but here we might send it in the body for the client to store or use a cookie too.
    // Let's use a secure cookie for refresh token as well.
    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.status(statusCode).json({
        success: true,
        message,
        user: sanitizeUser(user),
        accessToken: token, // Also return in body for mobile/alternative clients
    });
};

// Controller to signup a new user
const signupController = async (req, res) => {
    try {
        // Joi validation handles missing fields and formats now.
        // req.body contains sanitized/normalized values.
        const { fullName, email, password, bio, username } = req.body;

        const existingUser = await User.findOne({ $or: [{ email }, { username }] });

        if (existingUser) {
            if (existingUser.email === email) {
                const message = existingUser.googleId
                    ? 'This email is already registered. Try Google sign-in instead.'
                    : 'An account with this email already exists';
                return res.status(409).json({ success: false, message });
            }
            return res.status(409).json({ success: false, message: 'Username is already taken' });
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
            bio,
            authProvider: 'local',
            emailOtp: hashedOtp,
            otpExpiry: getOtpExpiry(),
        });

        // Send OTP email
        try {
            await sendOtpEmail(email, otp);
        } catch (mailError) {
            console.error('Failed to send welcome OTP:', mailError);
            // We still created the user, they can request a resend.
        }

        return res.status(201).json({
            success: true,
            message: 'Account created. Please verify your email with the OTP sent.',
            userId: newUser._id,
            email: newUser.email,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};


// Controller to login a user
const loginController = async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const password = req.body.password || '';

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email and password are required' });
        }

        const user = await User.findOne({ email }).select('+password');

        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        if (!user.password) {
            return res.status(400).json({ success: false, message: 'This account uses Google sign-in. Continue with Google instead.' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        if (!user.emailVerified) {
            return res.status(403).json({ 
                success: false, 
                message: 'Please verify your email before logging in.',
                needsVerification: true,
                email: user.email
            });
        }

        return respondWithSession(res, 200, 'Login successful', user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

const googleAuthController = async (req, res) => {
    try {
        const credential = req.body.credential;

        if (!credential) {
            return res.status(400).json({ success: false, message: 'Google credential is required' });
        }

        const payload = await verifyGoogleIdToken(credential, process.env.GOOGLE_CLIENT_ID);
        const email = normalizeEmail(payload.email);
        let user = await User.findOne({ email });

        if (!user) {
            const baseUsername = (payload.name || email.split('@')[0]).toLowerCase().replace(/[^a-z0-9_]/g, '');
            let username = baseUsername;
            let counter = 1;
            while (await User.findOne({ username })) {
                username = `${baseUsername}${counter}`;
                counter++;
            }
            user = await User.create({
                username,
                fullName: normalizeText(payload.name) || email.split('@')[0],
                email,
                googleId: payload.sub,
                authProvider: 'google',
                profilePic: payload.picture || '',
                bio: buildDefaultBio(normalizeText(payload.name) || email.split('@')[0]),
            });
        } else {
            const updates = {};

            if (user.googleId && user.googleId !== payload.sub) {
                return res.status(409).json({ success: false, message: 'This email is already linked to a different Google account' });
            }

            if (!user.googleId) {
                updates.googleId = payload.sub;
            }

            if (user.authProvider === 'local') {
                updates.authProvider = 'hybrid';
            }

            if (!user.profilePic && payload.picture) {
                updates.profilePic = payload.picture;
            }

            if (!user.bio) {
                updates.bio = buildDefaultBio(user.fullName);
            }

            if (Object.keys(updates).length > 0) {
                user = await User.findByIdAndUpdate(user._id, updates, { new: true });
            }
        }

        return respondWithSession(res, 200, 'Google sign-in successful', user);
    } catch (error) {
        console.error(error);
        return res.status(401).json({ success: false, message: error.message || 'Unable to verify Google account' });
    }
};

const logoutController = async (req, res) => {
    clearAuthCookie(res);

    return res.status(200).json({
        success: true,
        message: 'Logged out successfully',
    });
};


// Controller to check if user is authenticated
const checkAuthController = async (req, res) => {
    res.status(200).json({ success: true, user: sanitizeUser(req.user) });
};


// Controller to update user profile details
const updateProfileController = async (req, res) => {
    try {
        const profilePic = req.body.profilePic;
        const fullName = normalizeText(req.body.fullName);
        const bio = normalizeText(req.body.bio);
        const userId = req.user._id;
        let updatedData = null;

        if (!profilePic) {
            updatedData = await User.findByIdAndUpdate(
                userId,
                { bio, fullName },
                { new: true }
            );
        } else {
            const uploadResponse = await cloudinary.uploader.upload(profilePic, {
                folder: 'chat-app/profile-pictures',
                resource_type: 'image',
            });

            if (!uploadResponse.secure_url) {
                throw new Error('Image upload failed');
            }

            updatedData = await User.findByIdAndUpdate(userId, { 
                bio, 
                fullName, 
                profilePic: uploadResponse.secure_url,
            }, { new: true });
        }

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            user: sanitizeUser(updatedData),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

const blockUser = async (req, res) => {
    try {
        const userId = req.user._id;
        const { targetUserId } = req.body;

        await User.findByIdAndUpdate(userId, {
            $addToSet: { blockedUsers: targetUserId }
        });

        res.json({ success: true, message: 'User blocked' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const unblockUser = async (req, res) => {
    try {
        const userId = req.user._id;
        const { targetUserId } = req.body;

        await User.findByIdAndUpdate(userId, {
            $pull: { blockedUsers: targetUserId }
        });

        res.json({ success: true, message: 'User unblocked' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getBlockedUsers = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .populate('blockedUsers', 'fullName profilePic');
        res.json({ success: true, blockedUsers: user.blockedUsers });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const searchUsers = async (req, res) => {
    try {
        const { q } = req.query;
        const userId = req.user._id;

        if (!q || q.trim().length < 1) {
            return res.json({ success: true, users: [] });
        }

        const searchRegex = new RegExp(q.trim(), 'i');
        const blockedByMe = (await User.findById(userId).select('blockedUsers')).blockedUsers || [];
        const blockedMe = (await User.find({ blockedUsers: userId }).select('_id')).map(u => u._id.toString());

        const excludeIds = [userId.toString(), ...blockedByMe.map(id => id.toString()), ...blockedMe];

        const users = await User.find({
            _id: { $nin: excludeIds },
            $or: [
                { username: searchRegex },
                { fullName: searchRegex },
            ],
        }).select('username fullName profilePic bio followersCount followingCount');

        // Check follow status for each user
        const results = await Promise.all(users.map(async (u) => {
            const sentRequest = await FollowRequest.findOne({
                sender: userId, receiver: u._id,
            });
            const receivedRequest = await FollowRequest.findOne({
                sender: u._id, receiver: userId,
            });
            return {
                ...u.toObject(),
                followStatus: sentRequest?.status || null,
                followedBy: receivedRequest?.status === 'accepted' ? true : false,
            };
        }));

        res.json({ success: true, users: results });
    } catch (error) {
        console.error("Error searching users:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

const pushSubscribe = async (req, res) => {
    try {
        const subscription = req.body;
        await User.findByIdAndUpdate(req.user._id, { pushSubscription: subscription });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const sendOtpController = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const otp = generateOtp();
        const hashedOtp = await hashOtp(otp);

        user.emailOtp = hashedOtp;
        user.otpExpiry = getOtpExpiry();
        await user.save();

        await sendOtpEmail(email, otp);

        res.status(200).json({ success: true, message: 'OTP sent to email' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const verifyOtpController = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const user = await User.findOne({ email }).select('+emailOtp +otpExpiry');

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (isOtpExpired(user.otpExpiry)) {
            return res.status(400).json({ success: false, message: 'OTP has expired' });
        }

        const isValid = await verifyOtpHash(otp, user.emailOtp);
        if (!isValid) {
            return res.status(400).json({ success: false, message: 'Invalid OTP' });
        }

        user.emailVerified = true;
        user.emailOtp = null;
        user.otpExpiry = null;
        await user.save();

        return respondWithSession(res, 200, 'Email verified successfully', user);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const refreshTokenController = async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({ success: false, message: 'Refresh token required' });
        }

        const decoded = verifyRefreshToken(refreshToken);
        if (!decoded) {
            return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
        }

        const user = await User.findById(decoded.userId).select('+refreshToken');
        if (!user || !user.refreshToken) {
            return res.status(401).json({ success: false, message: 'User not found or token revoked' });
        }

        const isMatch = await bcrypt.compare(refreshToken, user.refreshToken);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid refresh token' });
        }

        // Generate new tokens
        const newAccessToken = signAuthToken(user._id);
        const newRefreshToken = signRefreshToken(user._id);

        // Update hashed refresh token
        user.refreshToken = await bcrypt.hash(newRefreshToken, 10);
        await user.save();

        setAuthCookie(res, newAccessToken);
        res.cookie('refreshToken', newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        res.status(200).json({
            success: true,
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = { 
    googleAuthController,
    logoutController,
    signupController, 
    loginController, 
    checkAuthController, 
    updateProfileController,
    blockUser,
    unblockUser,
    getBlockedUsers,
    pushSubscribe,
    searchUsers,
    sendOtpController,
    verifyOtpController,
    refreshTokenController,
};

