const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const { connectToDB } = require('./lib/db');
const { getAllowedOrigins } = require('./lib/utils');
const { sanitizeMongo, sanitizeXss } = require('./middleware/sanitize');
const { apiLimiter } = require('./middleware/rateLimiter');
const { errorHandler } = require('./middleware/errorHandler');

// Routes
const userRouter         = require('./routes/userRoutes');
const messageRouter      = require('./routes/messageRoutes');
const conversationRouter = require('./routes/conversationRoutes');
const followRouter       = require('./routes/followRoutes');
const groupRouter        = require('./routes/groupRoutes');
const statusRouter       = require('./routes/statusRoutes');
const notificationRouter = require('./routes/notificationRoutes');
const storyRouter        = require('./routes/storyRoutes');

require('./lib/cloudinary');

// ── Environment ──────────────────────────────────────────────
dotenv.config();

// ── App setup ────────────────────────────────────────────────
const app = express();
const allowedOrigins = getAllowedOrigins();

// Trust proxy (required for rate-limiter behind Render/Vercel load balancer)
app.set('trust proxy', 1);

// ── Security headers ─────────────────────────────────────────
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
}));

// ── CORS ─────────────────────────────────────────────────────
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
}));

// ── Body parsing ─────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cookieParser());

// ── Input sanitization ───────────────────────────────────────
app.use(sanitizeMongo);
app.use(sanitizeXss);

// ── Rate limiting (global) ───────────────────────────────────
app.use('/api', apiLimiter);

// ── Health check ─────────────────────────────────────────────
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        status: 'ok',
        env: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString(),
    });
});

// ── API routes ───────────────────────────────────────────────
app.use('/api/auth',          userRouter);
app.use('/api/conversations', conversationRouter);
app.use('/api/messages',      messageRouter);
app.use('/api/follow',        followRouter);
app.use('/api/groups',        groupRouter);
app.use('/api/status',        statusRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/stories',       storyRouter);

// ── 404 handler ──────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found.' });
});

// ── Global error handler (MUST be last) ─────────────────────
app.use(errorHandler);

// ── Server + Socket.io bootstrap ────────────────────────────
let server;

const startServer = async () => {
    try {
        await connectToDB();

        server = http.createServer(app);

        const io = require('socket.io')(server, {
            cors: {
                origin: allowedOrigins,
                credentials: true,
            },
            pingTimeout: 60000,
            pingInterval: 25000,
        });

        const { setupSocketServer } = require('./socket/socketServer');
        setupSocketServer(io);
        app.set('io', io);

        const PORT = process.env.PORT || 3000;
        server.listen(PORT, () => {
            console.log(`[MitraX] Server running on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
        });

    } catch (err) {
        console.error('[MitraX] Failed to start server:', err);
        process.exit(1);
    }
};

if (process.env.NODE_ENV !== 'test') {
    startServer();
}

// Export for Vercel serverless / test imports
module.exports = app;
