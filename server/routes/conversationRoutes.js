// ============================================================
// routes/conversationRoutes.js
// ============================================================
const express = require('express');
const { protectRoute } = require('../middleware/auth');
const {
    listConversations,
    getOrCreateDirect,
    getConversation,
    markConversationRead,
} = require('../controllers/conversation/conversationController');

const conversationRouter = express.Router();

// All conversation routes require authentication
conversationRouter.use(protectRoute);

conversationRouter.get('/',             listConversations);
conversationRouter.post('/direct',      getOrCreateDirect);
conversationRouter.get('/:id',          getConversation);
conversationRouter.patch('/:id/read',   markConversationRead);

module.exports = conversationRouter;
