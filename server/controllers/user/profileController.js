// ============================================================
// controllers/user/profileController.js
// Handles Profile Updates, Blocking, and Push Subscriptions
// ============================================================
const User = require('../../models/User');
const { cloudinary } = require('../../lib/cloudinary');
const { normalizeText, sanitizeUser } = require('../../lib/utils');
const { catchAsync, AppError } = require('../../middleware/errorHandler');
const { success } = require('../../utils/response');

exports.updateProfile = catchAsync(async (req, res) => {
    const { fullName, bio, profilePic } = req.body;
    const userId = req.user._id;

    const updates = {};
    if (fullName) updates.fullName = normalizeText(fullName);
    if (bio) updates.bio = normalizeText(bio);

    if (profilePic && profilePic.startsWith('data:image')) {
        const upload = await cloudinary.uploader.upload(profilePic, {
            folder: 'mitrax/profiles',
            resource_type: 'image',
        });
        updates.profilePic = upload.secure_url;
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updates, { new: true });
    
    return success(res, { user: sanitizeUser(updatedUser) }, 'Profile updated');
});

exports.toggleBlockUser = catchAsync(async (req, res) => {
    const { targetUserId } = req.body;
    const userId = req.user._id;

    if (targetUserId === userId.toString()) {
        throw new AppError('You cannot block yourself', 400);
    }

    const user = await User.findById(userId);
    const isBlocked = user.blockedUsers.includes(targetUserId);

    if (isBlocked) {
        user.blockedUsers.pull(targetUserId);
    } else {
        user.blockedUsers.push(targetUserId);
    }

    await user.save();

    return success(res, { isBlocked: !isBlocked }, isBlocked ? 'User unblocked' : 'User blocked');
});

exports.getBlockedUsers = catchAsync(async (req, res) => {
    const user = await User.findById(req.user._id).populate('blockedUsers', 'username fullName profilePic');
    return success(res, { blockedUsers: user.blockedUsers });
});

exports.pushSubscribe = catchAsync(async (req, res) => {
    const { subscription } = req.body;
    await User.findByIdAndUpdate(req.user._id, { pushSubscription: subscription });
    return success(res, {}, 'Push subscription updated');
});
