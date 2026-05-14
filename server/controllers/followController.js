const User = require("../models/User")
const FollowRequest = require("../models/FollowRequest")
const { createNotification } = require("./notificationController")
const { userSocketMap, getIO } = require("../socket/socketServer")

const sendFollowRequest = async (req, res) => {
  try {
    const senderId = req.user._id
    const { receiverId } = req.body

    if (senderId.toString() === receiverId) {
      return res.status(400).json({ success: false, message: "Cannot follow yourself" })
    }

    const existing = await FollowRequest.findOne({ sender: senderId, receiver: receiverId })
    if (existing) {
      return res.status(400).json({ success: false, message: "Request already sent" })
    }

    await FollowRequest.create({ sender: senderId, receiver: receiverId })

    // Emit socket event for real-time notification
    try {
      const io = getIO()
      const receiverSocket = userSocketMap[receiverId]
      if (receiverSocket) {
        io.to(receiverSocket).emit("followRequestReceived", { senderId })
      }
    } catch {}

    await createNotification({ recipient: receiverId, sender: senderId, type: "follow_request", text: "sent you a follow request" }).catch(() => {})

    res.status(201).json({ success: true, message: "Follow request sent" })
  } catch (error) {
    console.error("Error sending follow request:", error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

const acceptFollowRequest = async (req, res) => {
  try {
    const receiverId = req.user._id
    const { requestId } = req.body

    const request = await FollowRequest.findById(requestId)
    if (!request || request.receiver.toString() !== receiverId.toString()) {
      return res.status(404).json({ success: false, message: "Request not found" })
    }

    const senderId = request.sender

    request.status = "accepted"
    await request.save()

    // Auto-follow-back (Instagram-style): create/update reverse accepted request
    const reverseReq = await FollowRequest.findOne({
      sender: receiverId,
      receiver: senderId,
    })
    if (reverseReq) {
      if (reverseReq.status !== "accepted") {
        reverseReq.status = "accepted"
        await reverseReq.save()
      }
    } else {
      await FollowRequest.create({
        sender: receiverId,
        receiver: senderId,
        status: "accepted",
      })
    }

    // Update counts: sender follows receiver
    await User.findByIdAndUpdate(senderId, { $inc: { followingCount: 1 } })
    await User.findByIdAndUpdate(receiverId, { $inc: { followersCount: 1 } })
    // Update counts: receiver follows sender back
    await User.findByIdAndUpdate(receiverId, { $inc: { followingCount: 1 } })
    await User.findByIdAndUpdate(senderId, { $inc: { followersCount: 1 } })

    // Emit socket event for real-time sidebar update to BOTH users
    try {
      const io = getIO()
      const senderSocket = userSocketMap[senderId.toString()]
      const receiverSocket = userSocketMap[receiverId.toString()]
      if (senderSocket) io.to(senderSocket).emit("followRequestAccepted")
      if (receiverSocket) io.to(receiverSocket).emit("followRequestAccepted")
    } catch {}

    await createNotification({ recipient: senderId, sender: receiverId, type: "follow_accepted", text: "accepted your follow request" }).catch(() => {})

    res.json({ success: true, message: "Follow request accepted" })
  } catch (error) {
    console.error("Error accepting follow request:", error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

const declineFollowRequest = async (req, res) => {
  try {
    const receiverId = req.user._id
    const { requestId } = req.body

    const request = await FollowRequest.findById(requestId)
    if (!request || request.receiver.toString() !== receiverId.toString()) {
      return res.status(404).json({ success: false, message: "Request not found" })
    }

    request.status = "declined"
    await request.save()

    res.json({ success: true, message: "Follow request declined" })
  } catch (error) {
    console.error("Error declining follow request:", error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

const getFollowRequests = async (req, res) => {
  try {
    const userId = req.user._id
    const requests = await FollowRequest.find({ receiver: userId, status: "pending" })
      .populate("sender", "fullName profilePic bio")
      .sort({ createdAt: -1 })

    res.json({ success: true, requests })
  } catch (error) {
    console.error("Error fetching follow requests:", error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

const getFollowers = async (req, res) => {
  try {
    const { userId } = req.params
    const accepted = await FollowRequest.find({ receiver: userId, status: "accepted" })
      .populate("sender", "fullName profilePic bio")

    const followers = accepted.map((r) => r.sender)
    res.json({ success: true, followers })
  } catch (error) {
    console.error("Error fetching followers:", error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

const getFollowing = async (req, res) => {
  try {
    const { userId } = req.params
    const accepted = await FollowRequest.find({ sender: userId, status: "accepted" })
      .populate("receiver", "fullName profilePic bio")

    const following = accepted.map((r) => r.receiver)
    res.json({ success: true, following })
  } catch (error) {
    console.error("Error fetching following:", error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

module.exports = { sendFollowRequest, acceptFollowRequest, declineFollowRequest, getFollowRequests, getFollowers, getFollowing }
