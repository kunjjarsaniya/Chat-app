// ============================================================
// controllers/user/searchController.js
// Handles user discovery for starting new chats
// ============================================================
const User = require('../../models/User');
const { catchAsync } = require('../../middleware/errorHandler');
const { success } = require('../../utils/response');

/**
 * GET /api/users/search
 * Search for users by username or fullName
 */
exports.searchUsers = catchAsync(async (req, res) => {
    const { q } = req.query;
    const currentUserId = req.user._id;

    if (!q) return success(res, { users: [] });

    const users = await User.find({
        _id: { $ne: currentUserId },
        $or: [
            { username: { $regex: q, $options: 'i' } },
            { fullName: { $regex: q, $options: 'i' } }
        ]
    })
    .select('username fullName profilePic isOnline lastSeen')
    .limit(20)
    .lean();

    return success(res, { users });
});

/**
 * GET /api/users/suggested
 * Returns users that the current user might want to chat with 
 * (e.g., people they follow but haven't started a conversation with yet)
 */
exports.getSuggestedUsers = catchAsync(async (req, res) => {
    const userId = req.user._id;

    // This is a simplified version. In a real app, you might look at followers/following.
    // For now, let's return some active users excluding the ones we already have chats with.
    const users = await User.find({ _id: { $ne: userId } })
        .select('username fullName profilePic isOnline')
        .limit(10)
        .lean();

    return success(res, { users });
});
