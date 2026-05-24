import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getMessages, sendMessage, sendMediaMessage,
  editMessage, reactToMessage, deleteMessage,
  deleteMessageForEveryone, forwardMessage
} from '../controllers/messageController.js';
import { uploadMedia } from '../middleware/upload.js';

const router = express.Router();

router.get('/:conversationId', protect, getMessages);
router.post('/:conversationId', protect, sendMessage);
router.post('/:conversationId/media', protect, uploadMedia.single('file'), sendMediaMessage);
router.put('/:messageId', protect, editMessage);
router.post('/:messageId/reactions', protect, reactToMessage);
router.delete('/:messageId', protect, deleteMessage);
router.delete('/:messageId/everyone', protect, deleteMessageForEveryone);
router.post('/:messageId/forward', protect, forwardMessage);

export default router;
