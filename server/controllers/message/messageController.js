// ============================================================
// controllers/message/messageController.js
// Handles: getMessages, sendMessage, editMessage, deleteMessage
// ============================================================
const Message = require('../../models/Message');
const Conversation = require('../../models/Conversation');
const User = require('../../models/User');
const cloudinary = require('cloudinary').v2;
const { getIO, getUserSocket } = require('../../socket/socketServer');
const { catchAsync, AppError } = require('../../middleware/errorHandler');
const { success, error } = require('../../utils/response');
const EVENTS = require('../../constants/events');

/**
 * GET /api/messages/:conversationId
 * Fetch paginated messages for a specific conversation.
 */
exports.getMessages = catchAsync(async (req, res) => {
    const { conversationId } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    const userId = req.user._id;

    // Verify membership
    const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: userId,
    });
    if (!conversation) {
        throw new AppError('Conversation not found or access denied', 404);
    }

    const messages = await Message.find({ 
        conversationId,
        deletedFor: { $ne: userId } // Don't show messages user deleted for themselves
    })
        .sort({ createdAt: -1 })
        .skip(Number(offset))
        .limit(Number(limit))
        .populate('senderId', 'username fullName profilePic')
        .populate('replyTo')
        .lean();

    // Reverse to chronological order for client
    return success(res, { messages: messages.reverse() });
});

/**
 * POST /api/messages/:conversationId
 * Send a message (text, media, location, etc.)
 */
exports.sendMessage = catchAsync(async (req, res) => {
    const { conversationId } = req.params;
    const { text, type, mediaUrl, location, replyTo, disappearAfterHours } = req.body;
    const senderId = req.user._id;

    const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: senderId,
    });
    if (!conversation) {
        throw new AppError('Conversation not found', 404);
    }

    const disappearAt = disappearAfterHours 
        ? new Date(Date.now() + disappearAfterHours * 3600 * 1000) 
        : null;

    const messageData = {
        conversationId,
        senderId,
        type: type || 'text',
        text,
        mediaUrl,
        location,
        replyTo,
        disappearAt,
    };

    const newMessage = await Message.create(messageData);
    
    // Populate for response and socket
    const populated = await Message.findById(newMessage._id)
        .populate('senderId', 'username fullName profilePic')
        .populate('replyTo')
        .lean();

    // Update conversation metadata
    conversation.lastMessage = newMessage._id;
    conversation.lastMessageAt = newMessage.createdAt;
    await conversation.incrementUnread(senderId);

    // Emit to room
    const io = getIO();
    io.to(`conv:${conversationId}`).emit(EVENTS.NEW_MESSAGE, populated);

    return success(res, { message: populated }, 'Message sent', 201);
});

/**
 * PATCH /api/messages/:id/edit
 */
exports.editMessage = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { text } = req.body;
    const userId = req.user._id;

    const message = await Message.findOne({ _id: id, senderId: userId });
    if (!message) {
        throw new AppError('Message not found or unauthorized', 404);
    }

    if (message.type !== 'text') {
        throw new AppError('Only text messages can be edited', 400);
    }

    message.text = text;
    message.edited = true;
    message.editedAt = new Date();
    await message.save();

    const populated = await Message.findById(id)
        .populate('senderId', 'username fullName profilePic')
        .lean();

    const io = getIO();
    io.to(`conv:${message.conversationId}`).emit(EVENTS.MESSAGE_EDITED, populated);

    return success(res, { message: populated }, 'Message updated');
});

/**
 * DELETE /api/messages/:id
 * Supports "Delete for me" vs "Delete for everyone"
 */
exports.deleteMessage = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { everyone = false } = req.query;
    const userId = req.user._id;

    const message = await Message.findById(id);
    if (!message) throw new AppError('Message not found', 404);

    if (everyone) {
        if (message.senderId.toString() !== userId.toString()) {
            throw new AppError('Only the sender can delete for everyone', 403);
        }
        message.deletedForEveryone = true;
        message.text = 'This message was deleted';
        message.mediaUrl = null;
        // Optionally clear other media fields
        await message.save();

        const io = getIO();
        io.to(`conv:${message.conversationId}`).emit(EVENTS.MESSAGE_DELETED, { 
            messageId: id, 
            everyone: true 
        });
    } else {
        // Delete only for this user
        await Message.findByIdAndUpdate(id, { $addToSet: { deletedFor: userId } });
    }

    return success(res, {}, 'Message deleted');
});
