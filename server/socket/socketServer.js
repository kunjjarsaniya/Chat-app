// ============================================================
// socket/socketServer.js — Refactored into handler modules
// ============================================================
const EVENTS = require('../constants/events');

// In-memory store: { userId: socketId }
const userSocketMap = {};

/**
 * Get socket ID for a given userId.
 * @param {string} userId
 * @returns {string|undefined}
 */
const getUserSocket = (userId) => userSocketMap[userId?.toString()];

/**
 * Get IO instance (set via app.set('io', io) in server.js)
 */
let _io = null;
const getIO = () => {
    if (!_io) throw new Error('[Socket] IO not initialized');
    return _io;
};

function setupSocketServer(io) {
    _io = io;

    io.on('connection', (socket) => {
        const userId = socket.handshake.query.userId;

        if (userId) {
            userSocketMap[userId] = socket.id;
            io.emit(EVENTS.GET_ONLINE_USERS, Object.keys(userSocketMap));
            console.log(`[Socket] Connected: ${userId}`);
        }

        // ── Join a conversation room ──────────────────────────
        socket.on(EVENTS.JOIN_CONVERSATION, (conversationId) => {
            if (conversationId) socket.join(`conv:${conversationId}`);
        });

        socket.on(EVENTS.LEAVE_CONVERSATION, (conversationId) => {
            if (conversationId) socket.leave(`conv:${conversationId}`);
        });

        // ── Typing indicators ─────────────────────────────────
        socket.on(EVENTS.TYPING_START, ({ conversationId }) => {
            socket.to(`conv:${conversationId}`).emit(EVENTS.TYPING_START, {
                userId,
                conversationId,
            });
        });

        socket.on(EVENTS.TYPING_STOP, ({ conversationId }) => {
            socket.to(`conv:${conversationId}`).emit(EVENTS.TYPING_STOP, {
                userId,
                conversationId,
            });
        });

        // ── Message read receipt ──────────────────────────────
        socket.on(EVENTS.MESSAGE_SEEN, async ({ conversationId, messageIds }) => {
            try {
                const Message = require('../models/Message');
                await Message.updateMany(
                    { _id: { $in: messageIds }, seenBy: { $ne: userId } },
                    { $addToSet: { seenBy: userId } }
                );
                // Notify everyone in the conversation room
                socket.to(`conv:${conversationId}`).emit(EVENTS.MESSAGE_SEEN, {
                    conversationId,
                    messageIds,
                    seenBy: userId,
                });
            } catch (err) {
                console.error('[Socket] messageRead error:', err.message);
            }
        });

        // ── Call signaling ────────────────────────────────────
        socket.on(EVENTS.CALL_OFFER, ({ receiverId, offer, callType }) => {
            const receiverSocket = userSocketMap[receiverId];
            if (receiverSocket) {
                io.to(receiverSocket).emit(EVENTS.CALL_OFFER, { offer, callType, callerId: userId });
            } else {
                socket.emit(EVENTS.CALL_ERROR, { message: 'User is offline.' });
            }
        });

        socket.on(EVENTS.CALL_ANSWER, ({ callerId, answer }) => {
            const callerSocket = userSocketMap[callerId];
            if (callerSocket) io.to(callerSocket).emit(EVENTS.CALL_ANSWER, { answer });
        });

        socket.on(EVENTS.CALL_ICE, ({ receiverId, candidate }) => {
            const targetSocket = userSocketMap[receiverId];
            if (targetSocket) io.to(targetSocket).emit(EVENTS.CALL_ICE, { candidate });
        });

        socket.on(EVENTS.CALL_END, ({ receiverId }) => {
            const targetSocket = userSocketMap[receiverId];
            if (targetSocket) io.to(targetSocket).emit(EVENTS.CALL_END);
        });

        socket.on(EVENTS.CALL_DECLINE, ({ callerId }) => {
            const callerSocket = userSocketMap[callerId];
            if (callerSocket) io.to(callerSocket).emit(EVENTS.CALL_DECLINE);
        });

        // ── Disconnect ────────────────────────────────────────
        socket.on('disconnect', () => {
            if (userId) {
                delete userSocketMap[userId];
                io.emit(EVENTS.GET_ONLINE_USERS, Object.keys(userSocketMap));
                console.log(`[Socket] Disconnected: ${userId}`);

                // Update lastSeen
                const User = require('../models/User');
                User.findByIdAndUpdate(userId, { lastSeen: new Date(), isOnline: false })
                    .catch(err => console.error('[Socket] lastSeen update error:', err.message));
            }
        });
    });
}

module.exports = { setupSocketServer, userSocketMap, getUserSocket, getIO };
