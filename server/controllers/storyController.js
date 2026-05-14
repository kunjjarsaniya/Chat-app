const Story = require("../models/Story");
const FollowRequest = require("../models/FollowRequest");
const { cloudinary } = require("../lib/cloudinary");

const createStory = async (req, res) => {
    try {
        const { mediaUrl, mediaType, caption } = req.body;
        if (!mediaUrl) return res.status(400).json({ success: false, message: "Media required" });

        const upload = await cloudinary.uploader.upload(mediaUrl, {
            folder: "mitrax/stories",
            resource_type: mediaType === "video" ? "video" : "image",
        });

        const story = await Story.create({
            author: req.user._id,
            mediaUrl: upload.secure_url,
            mediaType: mediaType || "image",
            caption: caption || "",
        });

        const populated = await story.populate("author", "fullName profilePic username");
        res.status(201).json({ success: true, story: populated });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getFeedStories = async (req, res) => {
    try {
        const userId = req.user._id;
        // Get mutual followers
        const sent = await FollowRequest.find({ sender: userId, status: "accepted" }).select("receiver");
        const received = await FollowRequest.find({ receiver: userId, status: "accepted" }).select("sender");
        const iFollow = sent.map(r => r.receiver.toString());
        const followMe = received.map(r => r.sender.toString());
        const mutualIds = iFollow.filter(id => followMe.includes(id));
        const authorIds = [userId.toString(), ...mutualIds];

        const stories = await Story.find({
            author: { $in: authorIds },
            expiresAt: { $gt: new Date() },
        }).populate("author", "fullName profilePic username").sort({ createdAt: -1 });

        // Group by author
        const grouped = {};
        stories.forEach(s => {
            const aid = s.author._id.toString();
            if (!grouped[aid]) grouped[aid] = { author: s.author, stories: [], hasUnseen: false };
            grouped[aid].stories.push(s);
            if (!s.viewers.includes(userId)) grouped[aid].hasUnseen = true;
        });

        res.json({ success: true, groups: Object.values(grouped) });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const viewStory = async (req, res) => {
    try {
        await Story.findByIdAndUpdate(req.params.id, { $addToSet: { viewers: req.user._id } });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const deleteStory = async (req, res) => {
    try {
        const story = await Story.findOne({ _id: req.params.id, author: req.user._id });
        if (!story) return res.status(404).json({ success: false, message: "Story not found" });
        await story.deleteOne();
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = { createStory, getFeedStories, viewStory, deleteStory };
