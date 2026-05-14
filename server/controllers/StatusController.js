const Status = require("../models/Status");
const User = require("../models/User");
const FollowRequest = require("../models/FollowRequest");

const createStatus = async (req, res) => {
    try {
        const { media, text } = req.body;
        const userId = req.user._id;

        if (!media && !text) {
            return res.status(400).json({ success: false, message: "Media or text is required" });
        }

        const status = await Status.create({
            userId,
            media: media || undefined,
            text: text || "",
        });

        const populated = await Status.findById(status._id)
            .populate("userId", "fullName profilePic");

        res.status(201).json({ success: true, status: populated });
    } catch (error) {
        console.error("Error creating status:", error);
        res.status(500).json({ success: false, message: "Failed to create status" });
    }
};

const getMyStatus = async (req, res) => {
    try {
        const userId = req.user._id;
        const statuses = await Status.find({
            userId,
            expiresAt: { $gt: new Date() },
        })
            .populate("userId", "fullName profilePic")
            .populate("viewers.userId", "fullName profilePic")
            .sort({ createdAt: -1 });

        res.json({ success: true, statuses });
    } catch (error) {
        console.error("Error fetching my status:", error);
        res.status(500).json({ success: false, message: "Failed to fetch status" });
    }
};

const getFriendsStatus = async (req, res) => {
    try {
        const userId = req.user._id;
        const friendIds = await getFollowedUserIds(userId);

        const statuses = await Status.find({
            userId: { $in: friendIds },
            expiresAt: { $gt: new Date() },
        })
            .populate("userId", "fullName profilePic")
            .sort({ createdAt: -1 });

        res.json({ success: true, statuses });
    } catch (error) {
        console.error("Error fetching friends status:", error);
        res.status(500).json({ success: false, message: "Failed to fetch status" });
    }
};

const getFollowedUserIds = async (userId) => {
    const requests = await FollowRequest.find({
        sender: userId,
        status: "accepted",
    }).select("receiver");
    const received = await FollowRequest.find({
        receiver: userId,
        status: "accepted",
    }).select("sender");
    const ids = [
        ...requests.map((r) => r.receiver.toString()),
        ...received.map((r) => r.sender.toString()),
    ];
    return [...new Set(ids)];
};

const viewStatus = async (req, res) => {
    try {
        const { statusId } = req.params;
        const userId = req.user._id;

        const status = await Status.findById(statusId);
        if (!status) {
            return res.status(404).json({ success: false, message: "Status not found" });
        }

        const alreadyViewed = status.viewers.some(
            (v) => v.userId.toString() === userId.toString()
        );

        if (!alreadyViewed) {
            status.viewers.push({ userId });
            await status.save();
        }

        res.json({ success: true });
    } catch (error) {
        console.error("Error viewing status:", error);
        res.status(500).json({ success: false, message: "Failed to mark as viewed" });
    }
};

const deleteStatus = async (req, res) => {
    try {
        const { statusId } = req.params;
        const userId = req.user._id;

        const status = await Status.findById(statusId);
        if (!status) {
            return res.status(404).json({ success: false, message: "Status not found" });
        }
        if (status.userId.toString() !== userId.toString()) {
            return res.status(403).json({ success: false, message: "Not authorized" });
        }

        await Status.findByIdAndDelete(statusId);
        res.json({ success: true, message: "Status deleted" });
    } catch (error) {
        console.error("Error deleting status:", error);
        res.status(500).json({ success: false, message: "Failed to delete status" });
    }
};

module.exports = { createStatus, getMyStatus, getFriendsStatus, viewStatus, deleteStatus };
