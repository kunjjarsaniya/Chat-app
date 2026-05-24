import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getConversations,
  getOrCreateConversation,
  markAsRead,
  togglePinConversation,
  toggleMuteConversation,
  setDisappearingDuration
} from '../controllers/conversationController.js';

const router = express.Router();

router.get('/', protect, getConversations);
router.post('/:userId', protect, getOrCreateConversation);
router.put('/:conversationId/read', protect, markAsRead);
router.put('/:conversationId/pin', protect, togglePinConversation);
router.put('/:conversationId/mute', protect, toggleMuteConversation);
router.put('/:conversationId/disappearing', protect, setDisappearingDuration);

export default router;
