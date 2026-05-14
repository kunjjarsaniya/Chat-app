const express = require('express');
const { protectRoute } = require('../middleware/auth');
const messageController = require('../controllers/message/messageController');
const reactionController = require('../controllers/message/reactionController');
const forwardController = require('../controllers/message/forwardController');
const callController = require('../controllers/message/callController');

const router = express.Router();

// All routes are protected
router.use(protectRoute);

// Message CRUD
router.get('/:conversationId', messageController.getMessages);
router.post('/:conversationId', messageController.sendMessage);
router.patch('/:id/edit', messageController.editMessage);
router.delete('/:id', messageController.deleteMessage);

// Special Message Actions
router.post('/:id/react', reactionController.toggleReaction);
router.post('/:id/forward', forwardController.forwardMessage);

// Call Logs
router.post('/calls/log', callController.createCallLog);
router.get('/calls/history', callController.getCallLogs);

module.exports = router;
