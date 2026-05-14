// ============================================================
// constants/errorMessages.js — Centralized error strings
// ============================================================

module.exports = {
    // Auth
    AUTH_REQUIRED:          'Authentication required. Please log in.',
    INVALID_TOKEN:          'Invalid or expired session. Please log in again.',
    USER_NOT_FOUND:         'User not found.',
    INVALID_CREDENTIALS:    'Invalid email or password.',
    EMAIL_TAKEN:            'An account with this email already exists.',
    USERNAME_TAKEN:         'This username is already taken.',
    EMAIL_NOT_VERIFIED:     'Please verify your email before logging in.',
    INVALID_OTP:            'Invalid or expired OTP.',
    OTP_EXPIRED:            'OTP has expired. Please request a new one.',

    // Validation
    VALIDATION_FAILED:      'Validation failed.',
    REQUIRED_FIELDS:        'Please fill in all required fields.',
    INVALID_EMAIL:          'Please provide a valid email address.',
    WEAK_PASSWORD:          'Password must be at least 8 characters.',
    INVALID_USERNAME:       'Username must be 3–20 alphanumeric characters.',

    // Conversation / Message
    CONVERSATION_NOT_FOUND: 'Conversation not found.',
    MESSAGE_NOT_FOUND:      'Message not found.',
    NOT_PARTICIPANT:        'You are not a participant in this conversation.',
    CANNOT_MESSAGE_BLOCKED: 'You cannot message this user.',
    MESSAGE_DELETED:        'This message has been deleted.',

    // Follow
    FOLLOW_REQUEST_SENT:    'Follow request already sent.',
    ALREADY_FOLLOWING:      'You are already following this user.',
    NOT_FOLLOWING:          'You are not following this user.',

    // Server
    SERVER_ERROR:           'Something went wrong. Please try again later.',
    NOT_FOUND:              'The requested resource was not found.',
    TOO_MANY_REQUESTS:      'Too many requests. Please slow down.',
    FORBIDDEN:              'You do not have permission to perform this action.',
};
