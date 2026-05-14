// ============================================================
// utils/jwt.js — JWT sign + verify helpers
// ============================================================
const jwt = require('jsonwebtoken');

const JWT_SECRET          = () => process.env.JWT_SECRET;
const JWT_EXPIRES_IN      = () => process.env.JWT_EXPIRES_IN || '7d';

/**
 * Sign an access token for a userId.
 */
const signAccessToken = (userId) => {
    return jwt.sign(
        { sub: userId.toString() },
        JWT_SECRET(),
        { expiresIn: JWT_EXPIRES_IN() }
    );
};

/**
 * Verify and decode a token. Throws on invalid/expired.
 */
const verifyToken = (token) => {
    return jwt.verify(token, JWT_SECRET());
};

module.exports = { signAccessToken, verifyToken };
