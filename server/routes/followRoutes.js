const express = require("express")
const { protectRoute } = require("../middleware/auth")
const {
  sendFollowRequest,
  acceptFollowRequest,
  declineFollowRequest,
  getFollowRequests,
  getFollowers,
  getFollowing,
} = require("../controllers/followController")

const followRouter = express.Router()

followRouter.post("/request", protectRoute, sendFollowRequest)
followRouter.post("/accept", protectRoute, acceptFollowRequest)
followRouter.post("/decline", protectRoute, declineFollowRequest)
followRouter.get("/requests", protectRoute, getFollowRequests)
followRouter.get("/followers/:userId", protectRoute, getFollowers)
followRouter.get("/following/:userId", protectRoute, getFollowing)

module.exports = followRouter
