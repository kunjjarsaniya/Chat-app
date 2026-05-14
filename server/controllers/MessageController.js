const User = require("../models/User");
const Message = require("../models/Message");
const FollowRequest = require("../models/FollowRequest");
const cloudinary = require("cloudinary").v2;
const { userSocketMap, getIO } = require("../socket/socketServer");

// Get mutual followers for sidebar (Instagram-style)
const getUserForSidebar = async (req, res) => {
    try{
        const userId = req.user._id;
        const currentUser = await User.findById(userId).select("blockedUsers");
        const blockedByMe = currentUser.blockedUsers || [];
        const blockedByIds = blockedByMe.map(id => id.toString());

        // Users who blocked the current user
        const blockedMe = await User.find({ blockedUsers: userId }).select("_id");
        const blockedMeIds = blockedMe.map(u => u._id.toString());

        const excludedIds = [userId.toString(), ...blockedByIds, ...blockedMeIds];

        // Find mutual followers: accepted requests where current user is sender AND receiver
        const sentAccepted = await FollowRequest.find({
            sender: userId, status: "accepted",
        }).select("receiver");
        const receivedAccepted = await FollowRequest.find({
            receiver: userId, status: "accepted",
        }).select("sender");

        const iFollow = sentAccepted.map(r => r.receiver.toString());
        const followMe = receivedAccepted.map(r => r.sender.toString());

        // Mutual followers = intersection
        const mutualIds = iFollow.filter(id => followMe.includes(id))
            .filter(id => !excludedIds.includes(id));

        const finalUsers = await User.find({
            _id: { $in: mutualIds },
        }).select("username fullName profilePic bio lastSeen");

        // Count unseen messages
        const unseenMessages = {};
        await Promise.all(finalUsers.map(async (user) => {
            const count = await Message.countDocuments({
                senderId: user._id, receiverId: userId, seen: false
            });
            if (count > 0) unseenMessages[user._id] = count;
        }));

        res.status(200).json({ success: true, users: finalUsers, unseenMessages });
    } catch(error){
        console.error("Error fetching users for sidebar:", error.message);
        res.status(500).json({success: false, message: error.message });
    }
}


// Get all messages for selected user
const getMessages = async (req, res) => {
    try {
        // console.log('Request params:', req.params);
        // console.log('User ID:', req.user?._id);
        
        const { id: selectedUserId } = req.params;
        const myId = req.user?._id;

        if (!selectedUserId || !myId) {
            console.error('Missing required IDs:', { selectedUserId, myId });
            return res.status(400).json({ 
                success: false, 
                message: 'Missing required user IDs' 
            });
        }

        console.log('Fetching messages between:', myId, 'and', selectedUserId);
        
        const messages = await Message.find({
            $or: [
                { senderId: myId, receiverId: selectedUserId },
                { senderId: selectedUserId, receiverId: myId }
            ]
        })
        .populate('senderId', 'fullName profilePic')
        .populate('receiverId', 'fullName profilePic')
        .sort({ createdAt: 1 })
        .lean();

        // console.log('Found messages:', messages.length);

        try {
            await Message.updateMany(
                { 
                    senderId: selectedUserId, 
                    receiverId: myId, 
                    seen: false 
                },
                { $set: { seen: true } }
            );
        } catch (updateError) {
            console.error('Error updating message status:', updateError);
            // Continue even if update fails
        }

        res.status(200).json({ 
            success: true, 
            messages: messages || [] 
        });
    } catch (error) {
        console.error("Error in getMessages:", error);
        console.error('Error stack:', error.stack);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch messages',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};


// api to mark message as seen using message id
const markMessageAsSeen = async (req, res) => {
    try {
        const { id } = req.params;

        await Message.findByIdAndUpdate(
            id,
            { seen: true } 
        );

        res.status(200).json({ success: true });
    } catch (error) {
        console.error("Error marking message as seen:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
}


// Send message to selected user
const sendMessage = async (req, res) => {
    try {
        // console.log('=== SEND MESSAGE REQUEST ===');
        // console.log('Headers:', req.headers);
        // console.log('Body:', req.body);
        // console.log('Params:', req.params);
        // console.log('User:', req.user);
        
        const { text, image, audio, file, fileName, fileSize, location, replyTo, disappearAfter } = req.body || {};
        const senderId = req.user?._id;
        const receiverId = req.params?.id;
        
        if (!senderId || !receiverId) {
            return res.status(400).json({
                success: false,
                message: 'Missing sender or receiver ID'
            });
        }

        // Check if receiver exists
        const receiver = await User.findById(receiverId);
        if (!receiver) {
            return res.status(404).json({ success: false, message: 'Recipient not found' });
        }

        // Check mutual follow - Instagram style
        const sentAccepted = await FollowRequest.findOne({
            sender: senderId, receiver: receiverId, status: "accepted"
        });
        const receivedAccepted = await FollowRequest.findOne({
            sender: receiverId, receiver: senderId, status: "accepted"
        });
        if (!sentAccepted || !receivedAccepted) {
            return res.status(403).json({
                success: false,
                message: 'You must be mutual followers to send messages'
            });
        }

        let imageUrl;
        let audioUrl;
        let fileUrl;
        let fileType = 'text';

        if (image) {
            try {
                const cloudinaryConfigured = process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY;

                if (cloudinaryConfigured) {
                    const uploadResponse = await cloudinary.uploader.upload(image, {
                        folder: "chat-app/images",
                        resource_type: "image"
                    });
                    imageUrl = uploadResponse.secure_url;
                } else {
                    imageUrl = image;
                    fileType = 'image_base64';
                }
            } catch (uploadError) {
                console.error('Cloudinary upload failed, storing inline:', uploadError.message);
                imageUrl = image;
                fileType = 'image_base64';
            }
        }

        if (audio) {
            try {
                const cloudinaryConfigured = process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY;

                if (cloudinaryConfigured) {
                    const uploadResponse = await cloudinary.uploader.upload(audio, {
                        folder: "chat-app/audio",
                        resource_type: "video"
                    });
                    audioUrl = uploadResponse.secure_url;
                } else {
                    audioUrl = audio;
                    fileType = 'audio_base64';
                }
            } catch (uploadError) {
                console.error('Cloudinary audio upload failed, storing inline:', uploadError.message);
                audioUrl = audio;
                fileType = 'audio_base64';
            }
        }

        if (file) {
            fileUrl = file;
            fileType = 'file_base64';
        }

        let newMessage;
        try {
            newMessage = await Message.create({
                senderId,
                receiverId,
                text: text || '',
                image: imageUrl || undefined,
                audio: audioUrl || undefined,
                file: fileUrl || undefined,
                fileName: fileName || undefined,
                fileSize: fileSize || undefined,
                location: location || undefined,
                replyTo: replyTo || undefined,
                disappearAt: disappearAfter
                    ? new Date(Date.now() + disappearAfter * 3600 * 1000)
                    : undefined,
            });
            // console.log('Message created:', newMessage);
        } catch (createError) {
            console.error('Error creating message:', createError);
            return res.status(500).json({ 
                success: false, 
                message: 'Error creating message',
                error: createError.message 
            });
        }

        // Populate the sender and receiver details
        try {
            newMessage = await Message.findById(newMessage._id)
                .populate('senderId', 'fullName profilePic')
                .populate('receiverId', 'fullName profilePic')
                .populate('replyTo');
            // console.log('Populated message:', newMessage);
        } catch (populateError) {
            console.error('Error populating message:', populateError);
            // Continue with unpopulated message rather than failing
            newMessage = await Message.findById(newMessage._id);
        }

        // Emit the new message to the receiver's socket
        try {
            const io = getIO();
            const receiverSocketId = userSocketMap[receiverId];
            const senderSocketId = userSocketMap[newMessage.senderId._id || newMessage.senderId];
            
            if (receiverSocketId) {
                // console.log('Emitting newMessage to receiver socket:', receiverSocketId);
                io.to(receiverSocketId).emit("newMessage", newMessage);
            }
            
            // Also emit to sender for UI update if different from receiver
            if (senderSocketId && senderSocketId !== receiverSocketId) {
                // console.log('Emitting newMessage to sender socket:', senderSocketId);
                io.to(senderSocketId).emit("newMessage", newMessage);
            }
            
            if (!receiverSocketId && !senderSocketId) {
                // console.log('No active sockets found for message delivery:', { 
                //     receiverId,
                //     senderId: newMessage.senderId._id || newMessage.senderId
                // });
            }
        } catch (socketError) {
            console.error('Error in socket emission:', socketError);
            // Don't fail the request if socket emission fails
        }

        res.status(201).json({ 
            success: true, 
            newMessage: newMessage 
        });
    } catch (error) {
        console.error("Error sending message:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};


const editMessage = async (req, res) => {
    try {
        const { id } = req.params
        const { text } = req.body
        const userId = req.user._id

        const message = await Message.findById(id)
        if (!message) return res.status(404).json({ success: false, message: "Message not found" })
        if (message.senderId.toString() !== userId.toString()) {
            return res.status(403).json({ success: false, message: "Not authorized" })
        }

        message.text = text
        message.edited = true
        await message.save()

        const populated = await Message.findById(id)
            .populate('senderId', 'fullName profilePic')
            .populate('receiverId', 'fullName profilePic')

        res.json({ success: true, message: populated })
    } catch (error) {
        console.error("Error editing message:", error.message)
        res.status(500).json({ success: false, message: error.message })
    }
}

const deleteMessage = async (req, res) => {
    try {
        const { id } = req.params
        const userId = req.user._id

        const message = await Message.findById(id)
        if (!message) return res.status(404).json({ success: false, message: "Message not found" })
        if (message.senderId.toString() !== userId.toString()) {
            return res.status(403).json({ success: false, message: "Not authorized" })
        }

        message.deleted = true
        message.text = "This message was deleted"
        message.image = undefined
        await message.save()

        res.json({ success: true, message: "Message deleted" })
    } catch (error) {
        console.error("Error deleting message:", error.message)
        res.status(500).json({ success: false, message: error.message })
    }
}

const createCallLog = async (req, res) => {
    try {
        const { receiverId, callType, status, duration } = req.body
        const senderId = req.user._id

        const message = await Message.create({
            senderId,
            receiverId,
            text: status === 'ended'
                ? `${callType === 'audio' ? 'Audio' : 'Video'} call`
                : status === 'missed'
                ? `Missed ${callType === 'audio' ? 'audio' : 'video'} call`
                : `Call declined`,
            callLog: { type: status, duration: duration || 0, callType },
        })

        const populated = await Message.findById(message._id)
            .populate('senderId', 'fullName profilePic')
            .populate('receiverId', 'fullName profilePic')

        // Emit to both users
        try {
            const io = getIO()
            const senderSocket = userSocketMap[senderId]
            const receiverSocket = userSocketMap[receiverId]
            if (senderSocket) io.to(senderSocket).emit("newMessage", populated)
            if (receiverSocket) io.to(receiverSocket).emit("newMessage", populated)
        } catch {}

        res.status(201).json({ success: true, newMessage: populated })
    } catch (error) {
        console.error("Error creating call log:", error.message)
        res.status(500).json({ success: false, message: error.message })
    }
}

const toggleReaction = async (req, res) => {
    try {
        const { messageId } = req.params
        const { emoji } = req.body
        const userId = req.user._id

        const message = await Message.findById(messageId)
        if (!message) {
            return res.status(404).json({ success: false, message: "Message not found" })
        }

        const existingIndex = message.reactions.findIndex(
            (r) => r.userId.toString() === userId.toString() && r.emoji === emoji
        )

        if (existingIndex > -1) {
            message.reactions.splice(existingIndex, 1)
        } else {
            const existingSameUserDifferentEmoji = message.reactions.findIndex(
                (r) => r.userId.toString() === userId.toString()
            )
            if (existingSameUserDifferentEmoji > -1) {
                message.reactions.splice(existingSameUserDifferentEmoji, 1)
            }
            message.reactions.push({ emoji, userId })
        }

        await message.save()

        const populated = await Message.findById(message._id)
            .populate("reactions.userId", "fullName profilePic")

        try {
            const io = getIO()
            const senderSocket = userSocketMap[message.senderId?.toString() || message.senderId]
            const receiverSocket = message.receiverId ? userSocketMap[message.receiverId?.toString() || message.receiverId] : null
            if (senderSocket) io.to(senderSocket).emit("messageReaction", { messageId: message._id, reactions: populated.reactions })
            if (receiverSocket && receiverSocket !== senderSocket) io.to(receiverSocket).emit("messageReaction", { messageId: message._id, reactions: populated.reactions })
        } catch {}

        res.json({ success: true, reactions: populated.reactions })
    } catch (error) {
        console.error("Error toggling reaction:", error.message)
        res.status(500).json({ success: false, message: error.message })
    }
}

const forwardMessage = async (req, res) => {
    try {
        const { messageId, targetUserId } = req.body
        const senderId = req.user._id

        const original = await Message.findById(messageId)
        if (!original) {
            return res.status(404).json({ success: false, message: "Original message not found" })
        }

        const newMessage = await Message.create({
            senderId,
            receiverId: targetUserId,
            text: original.text || '',
            image: original.image || undefined,
            audio: original.audio || undefined,
            file: original.file || undefined,
            fileName: original.fileName || undefined,
            fileSize: original.fileSize || undefined,
            location: original.location || undefined,
            forwarded: true,
        })

        const populated = await Message.findById(newMessage._id)
            .populate('senderId', 'fullName profilePic')
            .populate('receiverId', 'fullName profilePic')

        try {
            const io = getIO()
            const receiverSocket = userSocketMap[targetUserId]
            if (receiverSocket) io.to(receiverSocket).emit("newMessage", populated)
        } catch {}

        res.status(201).json({ success: true, newMessage: populated })
    } catch (error) {
        console.error("Error forwarding message:", error.message)
        res.status(500).json({ success: false, message: error.message })
    }
}

module.exports = { 
    getUserForSidebar, 
    getMessages, 
    sendMessage, 
    markMessageAsSeen,
    editMessage,
    deleteMessage,
    createCallLog,
    toggleReaction,
    forwardMessage,
};