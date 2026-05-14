// ============================================================
// controllers/conversation/conversationController.js
// Handles: list conversations, get/create direct, mark read
// ============================================================
const Conversation = require('../../models/Conversation');
const User = require('../../models/User');
const { catchAsync, AppError } = require('../../middleware/errorHandler');
const { success, error } = require('../../utils/response');
const ERR = require('../../constants/errorMessages');

// ----------------------------------------------------------------
// GET /api/conversations
// List all conversations for the authenticated user, sorted by latest
// ----------------------------------------------------------------
exports.listConversations = catchAsync(async (req, res) => {
    const userId = req.user._id;

    const conversations = await Conversation.find({
        participants: userId,
        isActive: true,
    })
        .sort({ lastMessageAt: -1 })
        .populate('participants', 'username fullName profilePic isOnline lastSeen')
        .populate({
            path: 'lastMessage',
            select: 'type text mediaUrl senderId createdAt deletedForEveryone',
        })
        .lean();

    // Attach unread count for the requesting user
    const formatted = conversations.map((conv) => ({
        ...conv,
        unreadCount: conv.unreadCounts?.[userId.toString()] || 0,
        // Remove the Map internals from lean output
        unreadCounts: undefined,
    }));

    return success(res, { conversations: formatted });
});

// ----------------------------------------------------------------
// POST /api/conversations/direct
// Get or create a direct 1-to-1 conversation with another user
// Body: { userId: "<targetUserId>" }
// ----------------------------------------------------------------
exports.getOrCreateDirect = catchAsync(async (req, res) => {
    const { userId: targetId } = req.body;
    const myId = req.user._id;

    if (!targetId) {
        return error(res, 'Target userId is required.', 400);
    }

    if (targetId === myId.toString()) {
        return error(res, 'You cannot start a conversation with yourself.', 400);
    }

    // Verify target exists
    const targetUser = await User.findById(targetId).select('username fullName profilePic isOnline lastSeen blockedUsers');
    if (!targetUser) {
        return error(res, ERR.USER_NOT_FOUND, 404);
    }

    // Block checks both ways
    const isBlockedByTarget = targetUser.blockedUsers?.some(id => id.toString() === myId.toString());
    const isBlockedByMe     = req.user.blockedUsers?.some(id => id.toString() === targetId);
    if (isBlockedByTarget || isBlockedByMe) {
        return error(res, ERR.CANNOT_MESSAGE_BLOCKED, 403);
    }

    const conversation = await Conversation.findOrCreateDirect(myId, targetId);

    const populated = await Conversation.findById(conversation._id)
        .populate('participants', 'username fullName profilePic isOnline lastSeen')
        .populate({ path: 'lastMessage', select: 'type text mediaUrl senderId createdAt' });

    return success(res, { conversation: populated }, 'Conversation ready', 200);
});

// ----------------------------------------------------------------
// GET /api/conversations/:id
// Get a single conversation by ID (must be participant)
// ----------------------------------------------------------------
exports.getConversation = catchAsync(async (req, res) => {
    const userId = req.user._id;

    const conversation = await Conversation.findOne({
        _id: req.params.id,
        participants: userId,
    })
        .populate('participants', 'username fullName profilePic isOnline lastSeen')
        .populate({ path: 'lastMessage', select: 'type text mediaUrl senderId createdAt' });

    if (!conversation) {
        return error(res, ERR.CONVERSATION_NOT_FOUND, 404);
    }

    return success(res, {
        conversation: {
            ...conversation.toObject(),
            unreadCount: conversation.unreadCounts?.get(userId.toString()) || 0,
        },
    });
});

// ----------------------------------------------------------------
// PATCH /api/conversations/:id/read
// Reset unread count to 0 for the requesting user
// ----------------------------------------------------------------
exports.markConversationRead = catchAsync(async (req, res) => {
    const userId = req.user._id;

    const conversation = await Conversation.findOne({
        _id: req.params.id,
        participants: userId,
    });

    if (!conversation) {
        return error(res, ERR.CONVERSATION_NOT_FOUND, 404);
    }

    await conversation.resetUnread(userId);

    return success(res, {}, 'Marked as read');
});
