import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getConversations,
  getOrCreateConversation,
  markAsRead
} from '../controllers/conversationController.js';

const router = express.Router();

router.get('/', protect, getConversations);
router.post('/:userId', protect, getOrCreateConversation);
router.put('/:conversationId/read', protect, markAsRead);

export default router;
