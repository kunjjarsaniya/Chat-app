const jwt = require('jsonwebtoken');

const AUTH_COOKIE_NAME = 'gappa_auth';
const AUTH_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

const normalizeText = (value) => (
    typeof value === 'string' ? value.trim() : ''
);

const normalizeEmail = (value) => normalizeText(value).toLowerCase();

const validateEmail = (email) => (
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
);

const validatePassword = (password) => (
    typeof password === 'string' && password.length >= 8
);

const getCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: AUTH_DURATION_MS,
    path: '/',
});

const signAuthToken = (userId) => (
    jwt.sign({ sub: userId.toString() }, process.env.JWT_SECRET, { expiresIn: '15m' }) // Short-lived access token
);

const signRefreshToken = (userId) => (
    jwt.sign({ userId: userId.toString() }, process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET, { expiresIn: '7d' })
);

const verifyRefreshToken = (token) => {
    try {
        return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET);
    } catch (e) {
        return null;
    }
};

const setAuthCookie = (res, token) => {
    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());
};


const clearAuthCookie = (res) => {
    res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
};

const parseCookies = (cookieHeader = '') => (
    cookieHeader
        .split(';')
        .map((chunk) => chunk.trim())
        .filter(Boolean)
        .reduce((cookies, chunk) => {
            const separatorIndex = chunk.indexOf('=');

            if (separatorIndex === -1) {
                return cookies;
            }

            const key = chunk.slice(0, separatorIndex).trim();
            const value = decodeURIComponent(chunk.slice(separatorIndex + 1).trim());

            if (key) {
                cookies[key] = value;
            }

            return cookies;
        }, {})
);

const getTokenFromRequest = (req) => {
    const cookies = parseCookies(req.headers.cookie);
    const authorizationHeader = req.headers.authorization || '';

    if (cookies[AUTH_COOKIE_NAME]) {
        return cookies[AUTH_COOKIE_NAME];
    }

    if (authorizationHeader.startsWith('Bearer ')) {
        return authorizationHeader.slice(7).trim();
    }

    return req.headers.token || req.headers['x-auth-token'] || null;
};

const sanitizeUser = (user) => {
    const rawUser = typeof user?.toObject === 'function'
        ? user.toObject()
        : { ...user };

    delete rawUser.password;
    delete rawUser.__v;

    return rawUser;
};

const getAllowedOrigins = () => {
    const configuredOrigins = [
        process.env.CLIENT_URL,
        process.env.FRONTEND_URL,
    ]
        .filter(Boolean)
        .flatMap((value) => value.split(','))
        .map((value) => value.trim())
        .filter(Boolean);

    const fallbackOrigins = [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:4173',
        'http://127.0.0.1:4173',
    ];

    return [...new Set([...configuredOrigins, ...fallbackOrigins])];
};

module.exports = {
    AUTH_COOKIE_NAME,
    clearAuthCookie,
    getAllowedOrigins,
    getTokenFromRequest,
    normalizeEmail,
    normalizeText,
    sanitizeUser,
    setAuthCookie,
    signAuthToken,
    signRefreshToken,
    verifyRefreshToken,
    validateEmail,
    validatePassword,
};

