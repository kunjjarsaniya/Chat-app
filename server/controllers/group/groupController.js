// ============================================================
// controllers/group/groupController.js
// Handles Group Creation, Management, and Membership
// ============================================================
const Conversation = require('../../models/Conversation');
const User = require('../../models/User');
const { catchAsync, AppError } = require('../../middleware/errorHandler');
const { success } = require('../../utils/response');
const { getIO } = require('../../socket/socketServer');
const EVENTS = require('../../constants/events');

/**
 * POST /api/groups
 * Create a new group
 */
exports.createGroup = catchAsync(async (req, res) => {
    const { name, description, participants, groupIcon } = req.body;
    const creatorId = req.user._id;

    if (!name || !participants || !Array.isArray(participants)) {
        throw new AppError('Name and participants are required', 400);
    }

    // Add creator to participants if not included
    const allParticipants = Array.from(new Set([...participants, creatorId.toString()]));

    const group = await Conversation.create({
        name,
        description,
        isGroup: true,
        participants: allParticipants,
        admins: [creatorId],
        groupIcon: groupIcon || '',
        creator: creatorId
    });

    const populatedGroup = await Conversation.findById(group._id)
        .populate('participants', 'username fullName profilePic isOnline')
        .populate('admins', 'username fullName profilePic')
        .lean();

    // Notify all participants via socket
    const io = getIO();
    allParticipants.forEach(userId => {
        io.to(`user:${userId}`).emit(EVENTS.GROUP_CREATED, populatedGroup);
    });

    return success(res, { group: populatedGroup }, 'Group created successfully', 201);
});

/**
 * PATCH /api/groups/:id
 * Update group info (name, description, icon)
 */
exports.updateGroup = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { name, description, groupIcon } = req.body;
    const userId = req.user._id;

    const group = await Conversation.findOne({ _id: id, isGroup: true, admins: userId });
    if (!group) throw new AppError('Group not found or you are not an admin', 404);

    if (name) group.name = name;
    if (description) group.description = description;
    if (groupIcon) group.groupIcon = groupIcon;

    await group.save();

    const populated = await Conversation.findById(id)
        .populate('participants', 'username fullName profilePic')
        .lean();

    const io = getIO();
    io.to(`conv:${id}`).emit(EVENTS.GROUP_UPDATED, populated);

    return success(res, { group: populated }, 'Group updated');
});

/**
 * POST /api/groups/:id/participants
 * Add participants (Admin only)
 */
exports.addParticipants = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { userIds } = req.body;
    const adminId = req.user._id;

    if (!userIds || !Array.isArray(userIds)) throw new AppError('userIds array required', 400);

    const group = await Conversation.findOne({ _id: id, isGroup: true, admins: adminId });
    if (!group) throw new AppError('Group not found or not admin', 404);

    group.participants = Array.from(new Set([...group.participants, ...userIds]));
    await group.save();

    const populated = await Conversation.findById(id)
        .populate('participants', 'username fullName profilePic')
        .lean();

    const io = getIO();
    io.to(`conv:${id}`).emit(EVENTS.GROUP_UPDATED, populated);
    
    // Also notify new users specifically
    userIds.forEach(uid => {
        io.to(`user:${uid}`).emit(EVENTS.GROUP_JOINED, populated);
    });

    return success(res, { group: populated }, 'Participants added');
});

/**
 * DELETE /api/groups/:id/participants/:userId
 * Remove participant or leave group
 */
exports.removeParticipant = catchAsync(async (req, res) => {
    const { id, userId } = req.params;
    const currentUserId = req.user._id;

    const group = await Conversation.findOne({ _id: id, isGroup: true, participants: currentUserId });
    if (!group) throw new AppError('Group not found', 404);

    const isAdmin = group.admins.includes(currentUserId);
    const isRemovingSelf = userId === currentUserId.toString();

    if (!isAdmin && !isRemovingSelf) {
        throw new AppError('Only admins can remove others', 403);
    }

    group.participants = group.participants.filter(p => p.toString() !== userId);
    group.admins = group.admins.filter(a => a.toString() !== userId);

    if (group.participants.length === 0) {
        await Conversation.findByIdAndDelete(id);
        return success(res, {}, 'Group dissolved');
    }

    // If last admin leaves, appoint new one
    if (group.admins.length === 0 && group.participants.length > 0) {
        group.admins.push(group.participants[0]);
    }

    await group.save();

    const io = getIO();
    io.to(`conv:${id}`).emit(EVENTS.GROUP_PARTICIPANT_REMOVED, { groupId: id, userId });
    io.to(`user:${userId}`).emit(EVENTS.GROUP_LEFT, { groupId: id });

    return success(res, {}, isRemovingSelf ? 'You left the group' : 'Participant removed');
});
