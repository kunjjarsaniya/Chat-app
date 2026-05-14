// ============================================================
// middleware/errorHandler.js — Global async error handler
// ============================================================

class AppError extends Error {
    constructor(message, statusCode = 500) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}

/**
 * Express error-handling middleware (must be last app.use()).
 * Handles both operational (AppError) and unexpected errors.
 */
const errorHandler = (err, req, res, next) => {
    const isProd = process.env.NODE_ENV === 'production';

    // Log every error server-side
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} — ${err.stack || err.message}`);

    // Mongoose CastError (bad ObjectId)
    if (err.name === 'CastError') {
        return res.status(400).json({ success: false, message: 'Invalid ID format.' });
    }

    // Mongoose duplicate key
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || {})[0] || 'field';
        return res.status(409).json({ success: false, message: `${field} is already taken.` });
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors).map(e => e.message);
        return res.status(422).json({ success: false, message: 'Validation failed.', errors });
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({ success: false, message: 'Invalid token.' });
    }
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
    }

    // Operational errors (thrown via AppError)
    if (err.isOperational) {
        return res.status(err.statusCode).json({ success: false, message: err.message });
    }

    // Unexpected errors — hide details in production
    return res.status(500).json({
        success: false,
        message: 'Internal server error.',
        ...(isProd ? {} : { stack: err.stack }),
    });
};

/**
 * Wrap async route handlers to avoid try/catch boilerplate.
 * Usage: router.get('/route', catchAsync(async (req, res) => { ... }))
 */
const catchAsync = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = { AppError, errorHandler, catchAsync };
