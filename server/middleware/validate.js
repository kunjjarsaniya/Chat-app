// ============================================================
// middleware/validate.js — Joi request body validation
// Usage: router.post('/signup', validate('signup'), controller)
// ============================================================
const Joi = require('joi');

const objectId = Joi.string().hex().length(24);

const schemas = {

    // --- Auth ---
    signup: Joi.object({
        fullName: Joi.string().trim().min(2).max(50).required()
            .messages({ 'string.min': 'Full name must be at least 2 characters.' }),
        username: Joi.string().alphanum().min(3).max(20).lowercase().required()
            .messages({ 'string.alphanum': 'Username can only contain letters and numbers.' }),
        email:    Joi.string().email({ tlds: { allow: false } }).lowercase().required(),
        password: Joi.string().min(8).required()
            .messages({ 'string.min': 'Password must be at least 8 characters.' }),
        bio:      Joi.string().max(150).allow('').optional(),
    }),

    login: Joi.object({
        email:    Joi.string().email({ tlds: { allow: false } }).lowercase().required(),
        password: Joi.string().required(),
    }),

    sendOtp: Joi.object({
        email: Joi.string().email({ tlds: { allow: false } }).lowercase().required(),
    }),

    verifyOtp: Joi.object({
        email: Joi.string().email({ tlds: { allow: false } }).lowercase().required(),
        otp:   Joi.string().length(6).pattern(/^\d+$/).required()
            .messages({ 'string.pattern.base': 'OTP must be 6 digits.' }),
    }),

    resetPassword: Joi.object({
        email:       Joi.string().email({ tlds: { allow: false } }).lowercase().required(),
        otp:         Joi.string().length(6).pattern(/^\d+$/).required(),
        newPassword: Joi.string().min(8).required(),
    }),

    updateProfile: Joi.object({
        fullName:    Joi.string().trim().min(2).max(50).optional(),
        bio:         Joi.string().max(150).allow('').optional(),
        profilePic:  Joi.string().uri().allow('').optional(),
        banner:      Joi.string().uri().allow('').optional(),
        username:    Joi.string().alphanum().min(3).max(20).lowercase().optional(),
    }),

    // --- Message ---
    sendMessage: Joi.object({
        type: Joi.string()
            .valid('text', 'image', 'video', 'audio', 'voice', 'file', 'location')
            .default('text'),
        text:      Joi.string().max(4096).when('type', { is: 'text', then: Joi.required() }),
        mediaUrl:  Joi.string().uri().optional(),
        fileName:  Joi.string().max(255).optional(),
        fileSize:  Joi.number().max(100 * 1024 * 1024).optional(), // 100 MB max
        mimeType:  Joi.string().optional(),
        duration:  Joi.number().optional(),
        replyTo:   objectId.optional(),
        location:  Joi.object({
            lat:     Joi.number().min(-90).max(90).required(),
            lng:     Joi.number().min(-180).max(180).required(),
            address: Joi.string().max(255).optional(),
        }).when('type', { is: 'location', then: Joi.required() }),
    }),

    editMessage: Joi.object({
        text: Joi.string().max(4096).required(),
    }),

    toggleReaction: Joi.object({
        emoji: Joi.string().max(10).required(),
    }),

    forwardMessage: Joi.object({
        messageId:       objectId.required(),
        conversationIds: Joi.array().items(objectId).min(1).max(10).required(),
    }),

    // --- Group ---
    createGroup: Joi.object({
        name:        Joi.string().trim().min(2).max(50).required(),
        description: Joi.string().max(200).allow('').optional(),
        memberIds:   Joi.array().items(objectId).min(1).max(256).required(),
        profilePic:  Joi.string().uri().allow('').optional(),
    }),

    updateGroup: Joi.object({
        name:        Joi.string().trim().min(2).max(50).optional(),
        description: Joi.string().max(200).allow('').optional(),
        profilePic:  Joi.string().uri().allow('').optional(),
    }),
};

/**
 * Returns an Express middleware that validates req.body against the named schema.
 * On failure, responds with 422 and an array of error messages.
 */
const validate = (schemaName) => (req, res, next) => {
    const schema = schemas[schemaName];
    if (!schema) {
        console.warn(`[validate] Unknown schema: "${schemaName}"`);
        return next();
    }

    const { error, value } = schema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
        convert: true,
    });

    if (error) {
        const errors = error.details.map(d => d.message);
        return res.status(422).json({
            success: false,
            message: 'Validation failed.',
            errors,
        });
    }

    req.body = value; // use sanitized/converted values
    next();
};

module.exports = { validate };
