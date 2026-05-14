// ============================================================
// controllers/message/callController.js
// Handles call logging (audio/video)
// ============================================================
const CallLog = require('../../models/CallLog');
const { catchAsync } = require('../../middleware/errorHandler');
const { success } = require('../../utils/response');

/**
 * POST /api/messages/call-log
 */
exports.createCallLog = catchAsync(async (req, res) => {
    const { receiverId, type, duration, status } = req.body;
    const senderId = req.user._id;

    const callLog = await CallLog.create({
        caller: senderId,
        receiver: receiverId,
        type,
        duration,
        status
    });

    return success(res, { callLog }, 'Call logged successfully', 201);
});

/**
 * GET /api/messages/call-logs
 */
exports.getCallLogs = catchAsync(async (req, res) => {
    const userId = req.user._id;

    const logs = await CallLog.find({
        $or: [{ caller: userId }, { receiver: userId }]
    })
    .populate('caller', 'username fullName profilePic')
    .populate('receiver', 'username fullName profilePic')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

    return success(res, { logs });
});
