// ============================================================
// models/Conversation.js — Conversation model (NEW)
// Wraps all direct and group message threads
// ============================================================
const mongoose = require('mongoose');
const { Schema } = mongoose;
const { ObjectId } = Schema.Types;

const ConversationSchema = new Schema(
    {
        /** 'direct' = 1-to-1 DM, 'group' = group chat */
        type: {
            type: String,
            enum: ['direct', 'group'],
            default: 'direct',
            required: true,
        },

        /** Exactly 2 users for direct, 2–256 for group */
        participants: [
            {
                type: ObjectId,
                ref: 'User',
                required: true,
            },
        ],

        /** Only set when type === 'group' */
        groupId: {
            type: ObjectId,
            ref: 'Group',
            default: null,
        },

        /** Reference to the most recent Message document */
        lastMessage: {
            type: ObjectId,
            ref: 'Message',
            default: null,
        },

        lastMessageAt: {
            type: Date,
            default: Date.now,
        },

        /**
         * Map of userId → unread count for that user.
         * e.g. { "64abc...": 3, "64def...": 0 }
         */
        unreadCounts: {
            type: Map,
            of: Number,
            default: {},
        },

        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

// --------------- Indexes ---------------
// Fast lookup of all conversations a user is in
ConversationSchema.index({ participants: 1 });

// Sort conversations by latest activity
ConversationSchema.index({ lastMessageAt: -1 });

// Ensure only ONE direct conversation exists per unique pair
// Prevent duplicates without sorting — we handle sorted order in the controller
ConversationSchema.index({ type: 1, participants: 1 });

// --------------- Statics ---------------
/**
 * Find or create a direct conversation between two users.
 * Participants array is always stored sorted to maintain uniqueness.
 */
ConversationSchema.statics.findOrCreateDirect = async function (userIdA, userIdB) {
    const sorted = [userIdA, userIdB].map(String).sort();

    let conversation = await this.findOne({
        type: 'direct',
        participants: { $all: sorted, $size: 2 },
    });

    if (!conversation) {
        conversation = await this.create({
            type: 'direct',
            participants: sorted,
        });
    }

    return conversation;
};

/**
 * Increment unread count for all participants except the sender.
 */
ConversationSchema.methods.incrementUnread = async function (senderId) {
    this.participants.forEach((pid) => {
        if (pid.toString() !== senderId.toString()) {
            const current = this.unreadCounts.get(pid.toString()) || 0;
            this.unreadCounts.set(pid.toString(), current + 1);
        }
    });
    await this.save();
};

/**
 * Reset unread count to 0 for a given user.
 */
ConversationSchema.methods.resetUnread = async function (userId) {
    this.unreadCounts.set(userId.toString(), 0);
    await this.save();
};

const Conversation = mongoose.model('Conversation', ConversationSchema);
module.exports = Conversation;
