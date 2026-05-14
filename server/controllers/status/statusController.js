// ============================================================
// controllers/status/statusController.js
// Handles User Status (Stories) - 24h expiration
// ============================================================
const Status = require('../../models/Status');
const User = require('../../models/User');
const { catchAsync, AppError } = require('../../middleware/errorHandler');
const { success } = require('../../utils/response');
const { getIO } = require('../../socket/socketServer');
const EVENTS = require('../../constants/events');

/**
 * POST /api/status
 * Create a new status update
 */
exports.createStatus = catchAsync(async (req, res) => {
    const { media, text } = req.body;
    const userId = req.user._id;

    const status = await Status.create({
        userId,
        media: media || '',
        text: text || ''
    });

    const populated = await Status.findById(status._id)
        .populate('userId', 'username fullName profilePic')
        .lean();

    // Notify contacts (simplified: notify all users or followers)
    const io = getIO();
    io.emit(EVENTS.STATUS_CREATED, populated);

    return success(res, { status: populated }, 'Status updated', 201);
});

/**
 * GET /api/status/feed
 * Get status updates from contacts
 */
exports.getStatusFeed = catchAsync(async (req, res) => {
    const userId = req.user._id;

    // In a real app, filter by following/contacts
    // For now, return all active statuses except own
    const feed = await Status.find({
        userId: { $ne: userId },
        expiresAt: { $gt: new Date() }
    })
    .populate('userId', 'username fullName profilePic')
    .sort({ createdAt: -1 })
    .lean();

    // Group by user
    const groupedFeed = feed.reduce((acc, status) => {
        const uid = status.userId._id.toString();
        if (!acc[uid]) {
            acc[uid] = {
                user: status.userId,
                statuses: []
            };
        }
        acc[uid].statuses.push(status);
        return acc;
    }, {});

    return success(res, { feed: Object.values(groupedFeed) });
});

/**
 * GET /api/status/me
 */
exports.getMyStatus = catchAsync(async (req, res) => {
    const statuses = await Status.find({
        userId: req.user._id,
        expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    return success(res, { statuses });
});

/**
 * POST /api/status/:id/view
 */
exports.viewStatus = catchAsync(async (req, res) => {
    const { id } = req.params;
    const userId = req.user._id;

    await Status.findByIdAndUpdate(id, {
        $addToSet: { viewers: { userId, viewedAt: new Date() } }
    });

    return success(res, {}, 'Status marked as viewed');
});

/**
 * DELETE /api/status/:id
 */
exports.deleteStatus = catchAsync(async (req, res) => {
    const { id } = req.params;
    const userId = req.user._id;

    const status = await Status.findOneAndDelete({ _id: id, userId });
    if (!status) throw new AppError('Status not found or unauthorized', 404);

    return success(res, {}, 'Status deleted');
});
