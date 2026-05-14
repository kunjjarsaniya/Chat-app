const mongoose = require("mongoose")

const FollowRequestSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  status: {
    type: String,
    enum: ["pending", "accepted", "declined"],
    default: "pending",
  },
}, { timestamps: true })

FollowRequestSchema.index({ sender: 1, receiver: 1 }, { unique: true })

const FollowRequest = mongoose.model("FollowRequest", FollowRequestSchema)

module.exports = FollowRequest
