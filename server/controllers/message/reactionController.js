// ============================================================
// controllers/message/reactionController.js
// Handles adding and removing reactions to messages
// ============================================================
const Message = require('../../models/Message');
const { getIO } = require('../../socket/socketServer');
const { catchAsync, AppError } = require('../../middleware/errorHandler');
const { success } = require('../../utils/response');
const EVENTS = require('../../constants/events');

/**
 * POST /api/messages/:id/react
 * Toggles a reaction (adds if new, removes if same, updates if different)
 */
exports.toggleReaction = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { emoji } = req.body;
    const userId = req.user._id;

    if (!emoji) throw new AppError('Emoji is required', 400);

    const message = await Message.findById(id);
    if (!message) throw new AppError('Message not found', 404);

    // Find if user already reacted
    const existingReactionIndex = message.reactions.findIndex(
        r => r.userId.toString() === userId.toString()
    );

    if (existingReactionIndex > -1) {
        if (message.reactions[existingReactionIndex].emoji === emoji) {
            // Remove if same emoji
            message.reactions.splice(existingReactionIndex, 1);
        } else {
            // Update if different emoji
            message.reactions[existingReactionIndex].emoji = emoji;
        }
    } else {
        // Add new reaction
        message.reactions.push({ userId, emoji });
    }

    await message.save();

    // Broadcast update
    const io = getIO();
    io.to(`conv:${message.conversationId}`).emit(EVENTS.MESSAGE_REACTION, {
        messageId: id,
        reactions: message.reactions
    });

    return success(res, { reactions: message.reactions }, 'Reaction updated');
});
