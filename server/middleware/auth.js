const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { getTokenFromRequest } = require('../lib/utils');

// Middleware to protect routes
const protectRoute = async (req, res, next) => {
    try {
        const token = getTokenFromRequest(req);

        if (!token) {
            return res.status(401).json({ success: false, message: 'Authentication required' });
        }

        let decoded;

        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (err) {
            return res.status(401).json({ success: false, message: 'Invalid or expired session' });
        }

        const userId = decoded.sub || decoded.id;
        const user = await User.findById(userId);

        if (!user) {
            return res.status(401).json({ success: false, message: 'User not found' });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = { protectRoute };
