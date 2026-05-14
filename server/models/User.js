const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
    },
    fullName: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
    },
    password: {
        type: String,
        default: null,
        minlength: 8,
        select: false,
    },
    googleId: {
        type: String,
        unique: true,
        sparse: true,
    },
    authProvider: {
        type: String,
        enum: ['local', 'google', 'hybrid'],
        default: 'local',
    },
    profilePic: {
        type: String,
        default: "",
    },
    bio: {
        type: String,
        default: "",
    },
    followersCount: {
        type: Number,
        default: 0,
    },
    followingCount: {
        type: Number,
        default: 0,
    },
    banner: {
        type: String,
        default: "",
    },
    lastSeen: {
        type: Date,
        default: Date.now,
    },
    blockedUsers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    }],
    pushSubscription: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
    },
    // --- Auth Hardening ---
    emailVerified: {
        type: Boolean,
        default: false,
    },
    emailOtp: {
        type: String,
        default: null,
        select: false,
    },
    otpExpiry: {
        type: Date,
        default: null,
        select: false,
    },
    refreshToken: {
        type: String,
        default: null,
        select: false,
    },
},{
    timestamps: true
});


const User = mongoose.model("User", UserSchema);

module.exports = User;
