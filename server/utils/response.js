// ============================================================
// utils/response.js — Standardized API response helpers
// Usage: success(res, { user }, 'Logged in', 200)
//        error(res, 'Not found', 404)
// ============================================================

/**
 * Send a successful JSON response.
 * @param {import('express').Response} res
 * @param {object} data   - Extra payload fields spread into the response body
 * @param {string} message
 * @param {number} statusCode
 */
const success = (res, data = {}, message = 'Success', statusCode = 200) => {
    return res.status(statusCode).json({
        success: true,
        message,
        ...data,
    });
};

/**
 * Send an error JSON response.
 * @param {import('express').Response} res
 * @param {string} message
 * @param {number} statusCode
 * @param {object|null} errors   - Optional validation errors array
 */
const error = (res, message = 'Error', statusCode = 400, errors = null) => {
    const body = { success: false, message };
    if (errors) body.errors = errors;
    return res.status(statusCode).json(body);
};

module.exports = { success, error };
