// server/lib/otp.js — OTP generation, hashing, and verification
const crypto = require('crypto');
const bcrypt = require('bcrypt');


const OTP_LENGTH = 6;
const OTP_TTL_MINUTES = 10;

/**
 * Generate a cryptographically secure 6-digit OTP.
 * @returns {string} Plain-text OTP
 */
const generateOtp = () => {
    // Cryptographically random number in [0, 1_000_000)
    const raw = crypto.randomInt(0, 10 ** OTP_LENGTH);
    return String(raw).padStart(OTP_LENGTH, '0');
};

/**
 * Hash an OTP with bcrypt for safe storage.
 * @param {string} otp - Plain-text OTP
 * @returns {Promise<string>} Hashed OTP
 */
const hashOtp = async (otp) => {
    return bcrypt.hash(otp, 10);
};

/**
 * Verify a plain-text OTP against a stored hash.
 * @param {string} otp        - Plain-text OTP from the user
 * @param {string} hashedOtp  - Stored bcrypt hash
 * @returns {Promise<boolean>}
 */
const verifyOtp = async (otp, hashedOtp) => {
    if (!otp || !hashedOtp) return false;
    return bcrypt.compare(otp, hashedOtp);
};

/**
 * Returns the expiry timestamp for a new OTP.
 * @returns {Date} Expiry date (now + OTP_TTL_MINUTES)
 */
const getOtpExpiry = () => {
    const expiry = new Date();
    expiry.setMinutes(expiry.getMinutes() + OTP_TTL_MINUTES);
    return expiry;
};

/**
 * Check whether an OTP expiry date has passed.
 * @param {Date} expiryDate
 * @returns {boolean} true = expired
 */
const isOtpExpired = (expiryDate) => {
    return !expiryDate || new Date() > new Date(expiryDate);
};

module.exports = { generateOtp, hashOtp, verifyOtp, getOtpExpiry, isOtpExpired };
