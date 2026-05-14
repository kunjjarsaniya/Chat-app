const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema({
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    sender:    { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    type:      { type: String, enum: ["message", "follow_request", "follow_accepted", "reaction", "mention"], required: true },
    entityId:  { type: mongoose.Schema.Types.ObjectId },
    entityType:{ type: String },
    text:      { type: String },
    isRead:    { type: Boolean, default: false },
}, { timestamps: true });

NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", NotificationSchema);
