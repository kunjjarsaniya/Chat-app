const express = require('express');
const { protectRoute } = require('../middleware/auth');
const groupController = require('../controllers/group/groupController');

const router = express.Router();

router.use(protectRoute);

router.post('/', groupController.createGroup);
router.patch('/:id', groupController.updateGroup);
router.post('/:id/participants', groupController.addParticipants);
router.delete('/:id/participants/:userId', groupController.removeParticipant);

module.exports = router;
