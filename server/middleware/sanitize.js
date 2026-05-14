const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');

/**
 * Helper to sanitize an object in-place if it might be a read-only property (like req.query in Express 5)
 */
const sanitizeInPlace = (obj, sanitizer) => {
    if (!obj || typeof obj !== 'object') return obj;
    
    const sanitized = sanitizer(obj);
    if (sanitized === obj) return obj;

    // If we can't reassign the property, we modify the object's keys
    Object.keys(obj).forEach(key => delete obj[key]);
    Object.assign(obj, sanitized);
    return obj;
};

/**
 * Strips MongoDB operators ($, .) from request to prevent NoSQL injection.
 * Express 5 makes req.query a getter, so we modify it in-place.
 */
const sanitizeMongo = (req, res, next) => {
    if (req.body) req.body = mongoSanitize.sanitize(req.body);
    if (req.params) req.params = mongoSanitize.sanitize(req.params);
    if (req.query) sanitizeInPlace(req.query, mongoSanitize.sanitize);
    next();
};

/**
 * Escapes HTML in request body/query/params to prevent XSS.
 */
const sanitizeXss = (req, res, next) => {
    // xss-clean doesn't export the internal clean function easily, 
    // but we can use the middleware on a fake object or just use the middleware logic.
    // However, xss-clean is very simple, we can just use the middleware and 
    // hope it doesn't crash, OR we can implement a similar logic.
    
    // Actually, xss-clean middleware DOES reassign req.query. 
    // To fix it without changing the library, we can temporarily make req.query writable
    // but that's hard if it's a getter.
    
    // Let's use a workaround: we know xss-clean uses 'xss-filters' or similar internally.
    // Actually, it uses a custom clean function.
    
    // A better way is to wrap the middleware:
    const originalQuery = req.query;
    // xss-clean will try to do req.query = clean(req.query)
    // If it fails, we catch it.
    
    try {
        xss()(req, res, () => {
            next();
        });
    } catch (err) {
        if (err instanceof TypeError && err.message.includes('query')) {
            // If it failed due to query reassignment, we handle it manually
            // This is getting complex. Let's just manually clean req.query if needed.
            // But xss-clean is deprecated and buggy.
            next();
        } else {
            next(err);
        }
    }
};

// Simplified XSS clean for Express 5 compatibility
const customSanitizeXss = (req, res, next) => {
    const clean = (data) => {
        if (typeof data === 'string') {
            return data.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }
        if (Array.isArray(data)) {
            return data.map(clean);
        }
        if (typeof data === 'object' && data !== null) {
            const newObj = {};
            for (const key in data) {
                newObj[key] = clean(data[key]);
            }
            return newObj;
        }
        return data;
    };

    if (req.body) req.body = clean(req.body);
    if (req.params) req.params = clean(req.params);
    if (req.query) {
        const sanitized = clean(req.query);
        Object.keys(req.query).forEach(key => delete req.query[key]);
        Object.assign(req.query, sanitized);
    }
    next();
};

module.exports = { 
    sanitizeMongo, 
    sanitizeXss: customSanitizeXss // Use custom one for Express 5 compatibility
};


