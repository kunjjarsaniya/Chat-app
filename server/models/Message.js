// ============================================================
// models/Message.js — Updated with conversationId + full media fields
// Backward-compatible: receiverId/groupId kept as optional for migration
// ============================================================
const mongoose = require('mongoose');
const { Schema } = mongoose;
const { ObjectId } = Schema.Types;

const MessageSchema = new Schema(
    {
        // ---- Core fields ----
        conversationId: {
            type: ObjectId,
            ref: 'Conversation',
            required: true,
            index: true,
        },
        senderId: {
            type: ObjectId,
            ref: 'User',
            required: true,
        },

        // ---- Message type ----
        type: {
            type: String,
            enum: ['text', 'image', 'video', 'audio', 'voice', 'file', 'location', 'call'],
            default: 'text',
        },

        // ---- Content ----
        text: {
            type: String,
            maxlength: 4096,
            default: null,
        },

        // ---- Media ----
        mediaUrl:       { type: String, default: null },  // image / video / audio / voice URL
        mediaThumbnail: { type: String, default: null },  // video thumbnail
        fileName:       { type: String, default: null },
        fileSize:       { type: Number, default: null },  // bytes
        mimeType:       { type: String, default: null },
        duration:       { type: Number, default: null },  // seconds (audio/video)

        // ---- Location ----
        location: {
            lat:     { type: Number },
            lng:     { type: Number },
            address: { type: String },
        },

        // ---- Reply / Forward ----
        replyTo: {
            type: ObjectId,
            ref: 'Message',
            default: null,
        },
        forwarded: {
            type: Boolean,
            default: false,
        },
        forwardedFrom: {
            type: ObjectId,
            ref: 'Message',
            default: null,
        },

        // ---- Reactions ----
        reactions: [
            {
                emoji:  { type: String, required: true },
                userId: { type: ObjectId, ref: 'User', required: true },
            },
        ],

        // ---- Delivery / Read receipts ----
        seenBy:      [{ type: ObjectId, ref: 'User' }],
        deliveredTo: [{ type: ObjectId, ref: 'User' }],

        // ---- Soft delete ----
        deletedFor:           [{ type: ObjectId, ref: 'User' }],  // "delete for me"
        deletedForEveryone:   { type: Boolean, default: false },   // "delete for everyone"

        // ---- Edit tracking ----
        edited:   { type: Boolean, default: false },
        editedAt: { type: Date, default: null },

        // ---- Call log (type: 'call') ----
        callLog: {
            callType: { type: String, enum: ['audio', 'video'] },
            status:   { type: String, enum: ['missed', 'answered', 'declined', 'cancelled'] },
            duration: { type: Number, default: 0 },
        },

        // ---- Disappearing messages ----
        disappearAt: {
            type: Date,
            default: null,
        },

        // ---- Legacy fields (kept for backward-compat during migration) ----
        receiverId: { type: ObjectId, ref: 'User', default: null },
        groupId:    { type: ObjectId, ref: 'Group', default: null },
    },
    {
        timestamps: true,
    }
);

// ---- Indexes ----
MessageSchema.index({ conversationId: 1, createdAt: 1 });
MessageSchema.index({ senderId: 1 });
// TTL index — auto-delete disappearing messages
MessageSchema.index({ disappearAt: 1 }, { expireAfterSeconds: 0, sparse: true });

const Message = mongoose.model('Message', MessageSchema);
module.exports = Message;
