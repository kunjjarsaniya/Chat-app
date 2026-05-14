// ============================================================
// controllers/message/forwardController.js
// Handles forwarding messages to one or more conversations
// ============================================================
const Message = require('../../models/Message');
const Conversation = require('../../models/Conversation');
const { getIO } = require('../../socket/socketServer');
const { catchAsync, AppError } = require('../../middleware/errorHandler');
const { success } = require('../../utils/response');
const EVENTS = require('../../constants/events');

/**
 * POST /api/messages/:id/forward
 * Forwards a message to multiple conversationIds
 */
exports.forwardMessage = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { targetConversationIds } = req.body; // Array of conversation IDs
    const senderId = req.user._id;

    if (!targetConversationIds || !Array.isArray(targetConversationIds)) {
        throw new AppError('targetConversationIds array is required', 400);
    }

    const originalMessage = await Message.findById(id);
    if (!originalMessage) throw new AppError('Original message not found', 404);

    const forwardedMessages = [];
    const io = getIO();

    for (const conversationId of targetConversationIds) {
        // Verify membership for each target
        const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: senderId
        });

        if (!conversation) continue;

        const newMessage = await Message.create({
            conversationId,
            senderId,
            type: originalMessage.type,
            text: originalMessage.text,
            mediaUrl: originalMessage.mediaUrl,
            location: originalMessage.location,
            isForwarded: true
        });

        const populated = await Message.findById(newMessage._id)
            .populate('senderId', 'username fullName profilePic')
            .lean();

        // Update conversation metadata
        conversation.lastMessage = newMessage._id;
        conversation.lastMessageAt = newMessage.createdAt;
        await conversation.incrementUnread(senderId);

        // Emit socket event
        io.to(`conv:${conversationId}`).emit(EVENTS.NEW_MESSAGE, populated);
        forwardedMessages.push(populated);
    }

    return success(res, { forwardedCount: forwardedMessages.length }, 'Messages forwarded');
});
