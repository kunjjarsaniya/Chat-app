const express = require("express");
const router = express.Router();
const { protectRoute } = require("../middleware/auth");
const { createStory, getFeedStories, viewStory, deleteStory } = require("../controllers/storyController");

router.get("/feed", protectRoute, getFeedStories);
router.post("/", protectRoute, createStory);
router.post("/:id/view", protectRoute, viewStory);
router.delete("/:id", protectRoute, deleteStory);

module.exports = router;
