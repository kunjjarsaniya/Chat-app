const express = require("express");
const router = express.Router();
const { protectRoute } = require("../middleware/auth");
const { getNotifications, markAllRead, markRead } = require("../controllers/notificationController");

router.get("/", protectRoute, getNotifications);
router.put("/read-all", protectRoute, markAllRead);
router.put("/:id/read", protectRoute, markRead);

module.exports = router;
