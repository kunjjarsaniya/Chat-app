const Group = require("../models/Group");
const Message = require("../models/Message");
const cloudinary = require("../lib/cloudinary");

const getGroupImageUrl = async (image, fullName) => {
    if (!image) return null;
    if (cloudinary && cloudinary.uploader) {
        try {
            const uploadRes = await cloudinary.uploader.upload(image, {
                folder: "group_avatars",
            });
            return uploadRes.secure_url;
        } catch {
            return image;
        }
    }
    return image;
};

const createGroup = async (req, res) => {
    try {
        const { name, members } = req.body;
        const adminId = req.user._id;

        if (!name || !members || !Array.isArray(members) || members.length === 0) {
            return res.status(400).json({ success: false, message: "Group name and members are required" });
        }

        const allMembers = [
            { userId: adminId, role: "admin" },
            ...members.map((id) => ({ userId: id, role: "member" })),
        ];

        const group = await Group.create({
            name,
            admin: adminId,
            members: allMembers,
        });

        const populated = await Group.findById(group._id)
            .populate("members.userId", "fullName profilePic")
            .populate("admin", "fullName profilePic");

        res.status(201).json({ success: true, group: populated });
    } catch (error) {
        console.error("Error creating group:", error);
        res.status(500).json({ success: false, message: "Failed to create group" });
    }
};

const getMyGroups = async (req, res) => {
    try {
        const userId = req.user._id;
        const groups = await Group.find({
            "members.userId": userId,
        })
            .populate("members.userId", "fullName profilePic")
            .populate("admin", "fullName profilePic")
            .sort({ updatedAt: -1 });

        res.json({ success: true, groups });
    } catch (error) {
        console.error("Error fetching groups:", error);
        res.status(500).json({ success: false, message: "Failed to fetch groups" });
    }
};

const getGroupMessages = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ success: false, message: "Group not found" });
        }

        const isMember = group.members.some((m) => m.userId.toString() === userId.toString());
        if (!isMember) {
            return res.status(403).json({ success: false, message: "Not a member of this group" });
        }

        const messages = await Message.find({ groupId })
            .populate("senderId", "fullName profilePic")
            .populate("replyTo")
            .sort({ createdAt: 1 });

        res.json({ success: true, messages });
    } catch (error) {
        console.error("Error fetching group messages:", error);
        res.status(500).json({ success: false, message: "Failed to fetch messages" });
    }
};

const sendGroupMessage = async (req, res) => {
    try {
        const { groupId } = req.params;
        const senderId = req.user._id;
        const { text, image, audio, file, fileName, fileSize, location, replyTo } = req.body;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ success: false, message: "Group not found" });
        }

        const isMember = group.members.some((m) => m.userId.toString() === senderId.toString());
        if (!isMember) {
            return res.status(403).json({ success: false, message: "Not a member of this group" });
        }

        let imageUrl = null;
        let audioUrl = null;

        if (image) {
            imageUrl = await getGroupImageUrl(image, req.user.fullName);
        }
        if (audio) {
            audioUrl = audio;
        }

        const newMessage = await Message.create({
            senderId,
            groupId,
            text: text || '',
            image: imageUrl || undefined,
            audio: audioUrl || undefined,
            file: file || undefined,
            fileName: fileName || undefined,
            fileSize: fileSize || undefined,
            location: location || undefined,
            replyTo: replyTo || undefined,
        });

        const populated = await Message.findById(newMessage._id)
            .populate("senderId", "fullName profilePic")
            .populate("replyTo");

        const io = req.app.get("io");
        if (io) {
            group.members.forEach((member) => {
                const memberId = member.userId.toString();
                io.to(memberId).emit("newGroupMessage", {
                    groupId,
                    message: populated,
                });
            });
        }

        res.status(201).json({ success: true, newMessage: populated });
    } catch (error) {
        console.error("Error sending group message:", error);
        res.status(500).json({ success: false, message: "Failed to send message" });
    }
};

const addMember = async (req, res) => {
    try {
        const { groupId, userId } = req.body;
        const requesterId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ success: false, message: "Group not found" });
        }

        if (group.admin.toString() !== requesterId.toString()) {
            return res.status(403).json({ success: false, message: "Only admin can add members" });
        }

        const alreadyMember = group.members.some((m) => m.userId.toString() === userId);
        if (alreadyMember) {
            return res.status(400).json({ success: false, message: "User is already a member" });
        }

        group.members.push({ userId, role: "member" });
        await group.save();

        const populated = await Group.findById(group._id)
            .populate("members.userId", "fullName profilePic")
            .populate("admin", "fullName profilePic");

        res.json({ success: true, group: populated });
    } catch (error) {
        console.error("Error adding member:", error);
        res.status(500).json({ success: false, message: "Failed to add member" });
    }
};

const removeMember = async (req, res) => {
    try {
        const { groupId, userId } = req.body;
        const requesterId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ success: false, message: "Group not found" });
        }

        if (group.admin.toString() !== requesterId.toString()) {
            return res.status(403).json({ success: false, message: "Only admin can remove members" });
        }

        if (userId === group.admin.toString()) {
            return res.status(400).json({ success: false, message: "Cannot remove the admin" });
        }

        group.members = group.members.filter((m) => m.userId.toString() !== userId);
        await group.save();

        const populated = await Group.findById(group._id)
            .populate("members.userId", "fullName profilePic")
            .populate("admin", "fullName profilePic");

        res.json({ success: true, group: populated });
    } catch (error) {
        console.error("Error removing member:", error);
        res.status(500).json({ success: false, message: "Failed to remove member" });
    }
};

const leaveGroup = async (req, res) => {
    try {
        const { groupId } = req.body;
        const userId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ success: false, message: "Group not found" });
        }

        const isMember = group.members.some((m) => m.userId.toString() === userId.toString());
        if (!isMember) {
            return res.status(400).json({ success: false, message: "You are not a member of this group" });
        }

        if (group.admin.toString() === userId.toString()) {
            return res.status(400).json({ success: false, message: "Admin cannot leave. Transfer admin or delete the group." });
        }

        group.members = group.members.filter((m) => m.userId.toString() !== userId.toString());
        await group.save();

        res.json({ success: true, message: "Left the group" });
    } catch (error) {
        console.error("Error leaving group:", error);
        res.status(500).json({ success: false, message: "Failed to leave group" });
    }
};

const updateGroup = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user._id;
        const { name, description, avatar } = req.body;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ success: false, message: "Group not found" });
        }

        if (group.admin.toString() !== userId.toString()) {
            return res.status(403).json({ success: false, message: "Only admin can update the group" });
        }

        if (name) group.name = name;
        if (description !== undefined) group.description = description;
        if (avatar) {
            const url = await getGroupImageUrl(avatar, group.name);
            if (url) group.avatar = url;
        }

        await group.save();

        const populated = await Group.findById(group._id)
            .populate("members.userId", "fullName profilePic")
            .populate("admin", "fullName profilePic");

        res.json({ success: true, group: populated });
    } catch (error) {
        console.error("Error updating group:", error);
        res.status(500).json({ success: false, message: "Failed to update group" });
    }
};

const transferAdmin = async (req, res) => {
    try {
        const { groupId, newAdminId } = req.body;
        const userId = req.user._id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ success: false, message: "Group not found" });
        }

        if (group.admin.toString() !== userId.toString()) {
            return res.status(403).json({ success: false, message: "Only admin can transfer admin role" });
        }

        const isMember = group.members.some((m) => m.userId.toString() === newAdminId);
        if (!isMember) {
            return res.status(400).json({ success: false, message: "User is not a member of this group" });
        }

        group.admin = newAdminId;
        const memberIdx = group.members.findIndex((m) => m.userId.toString() === newAdminId);
        if (memberIdx > -1) group.members[memberIdx].role = "admin";

        await group.save();

        const populated = await Group.findById(group._id)
            .populate("members.userId", "fullName profilePic")
            .populate("admin", "fullName profilePic");

        res.json({ success: true, group: populated });
    } catch (error) {
        console.error("Error transferring admin:", error);
        res.status(500).json({ success: false, message: "Failed to transfer admin" });
    }
};

module.exports = { createGroup, getMyGroups, getGroupMessages, sendGroupMessage, addMember, removeMember, leaveGroup, updateGroup, transferAdmin };
