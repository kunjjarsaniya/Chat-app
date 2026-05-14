const Notification = require("../models/Notification");
const { userSocketMap, getIO } = require("../socket/socketServer");

// Helper: create + emit notification
const createNotification = async ({ recipient, sender, type, entityId, entityType, text }) => {
    if (recipient.toString() === sender?.toString()) return;
    const notif = await Notification.create({ recipient, sender, type, entityId, entityType, text });
    try {
        const io = getIO();
        const socketId = userSocketMap[recipient.toString()];
        if (socketId) {
            const populated = await notif.populate("sender", "fullName profilePic username");
            io.to(socketId).emit("newNotification", populated);
        }
    } catch {}
    return notif;
};

const getNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ recipient: req.user._id })
            .populate("sender", "fullName profilePic username")
            .sort({ createdAt: -1 })
            .limit(50);
        const unreadCount = await Notification.countDocuments({ recipient: req.user._id, isRead: false });
        res.json({ success: true, notifications, unreadCount });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const markAllRead = async (req, res) => {
    try {
        await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const markRead = async (req, res) => {
    try {
        await Notification.findOneAndUpdate(
            { _id: req.params.id, recipient: req.user._id },
            { isRead: true }
        );
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = { createNotification, getNotifications, markAllRead, markRead };
