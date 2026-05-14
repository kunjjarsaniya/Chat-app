// ============================================================
// middleware/rateLimiter.js — express-rate-limit configs
// ============================================================
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const rateLimitHandler = (req, res) => {
    res.status(429).json({
        success: false,
        message: 'Too many requests. Please slow down and try again later.',
    });
};

/**
 * Auth routes: 5 attempts per 15 minutes (login, signup, OTP)
 */
exports.authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitHandler,
    skip: () => process.env.NODE_ENV === 'test',
});

/**
 * Forgot password / OTP send: 3 per hour per IP
 */
exports.otpLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 3,
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitHandler,
    skip: () => process.env.NODE_ENV === 'test',
});

/**
 * General API: 120 requests per minute
 */
exports.apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitHandler,
    skip: () => process.env.NODE_ENV === 'test',
});

/**
 * Search: 30 searches per minute
 */
exports.searchLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitHandler,
    skip: () => process.env.NODE_ENV === 'test',
});

/**
 * Message send: 60 messages per minute per user
 */
exports.messageLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    keyGenerator: (req) => {
        const userId = req.user?._id?.toString();
        return userId || ipKeyGenerator(req);
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitHandler,
    skip: () => process.env.NODE_ENV === 'test',
});
