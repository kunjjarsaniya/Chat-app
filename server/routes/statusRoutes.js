const express = require('express');
const { protectRoute } = require('../middleware/auth');
const statusController = require('../controllers/status/statusController');

const router = express.Router();

router.use(protectRoute);

router.post('/', statusController.createStatus);
router.get('/feed', statusController.getStatusFeed);
router.get('/me', statusController.getMyStatus);
router.post('/:id/view', statusController.viewStatus);
router.delete('/:id', statusController.deleteStatus);

module.exports = router;
