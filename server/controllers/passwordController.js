const User = require("../models/User");
const bcrypt = require("bcrypt");
const { generateOtp, hashOtp, verifyOtp: verifyOtpHash, getOtpExpiry, isOtpExpired } = require("../lib/otp");
const { sendOtpEmail, sendPasswordResetEmail } = require("../lib/mailer");

/**
 * Initiates forgot password flow by sending an OTP to the email.
 */
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ success: false, message: "Email is required" });

        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ success: false, message: "No account with this email" });

        const otp = generateOtp();
        const hashedOtp = await hashOtp(otp);

        user.emailOtp = hashedOtp;
        user.otpExpiry = getOtpExpiry();
        await user.save();

        await sendOtpEmail(email, otp);

        res.json({ success: true, message: "OTP sent to your email" });
    } catch (error) {
        console.error("Error in forgot password:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * Verifies the OTP for password reset.
 */
const verifyOtp = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const user = await User.findOne({ email }).select("+emailOtp +otpExpiry");

        if (!user || !user.emailOtp) {
            return res.status(400).json({ success: false, message: "No reset initiated for this email" });
        }

        if (isOtpExpired(user.otpExpiry)) {
            return res.status(400).json({ success: false, message: "OTP has expired" });
        }

        const isValid = await verifyOtpHash(otp, user.emailOtp);
        if (!isValid) {
            return res.status(400).json({ success: false, message: "Invalid OTP" });
        }

        res.json({ success: true, message: "OTP verified" });
    } catch (error) {
        console.error("Error verifying OTP:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * Resets the password after OTP verification.
 */
const resetPassword = async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;
        const user = await User.findOne({ email }).select("+emailOtp +otpExpiry");

        if (!user || !user.emailOtp) {
            return res.status(400).json({ success: false, message: "No reset initiated for this email" });
        }

        if (isOtpExpired(user.otpExpiry)) {
            return res.status(400).json({ success: false, message: "OTP has expired" });
        }

        const isValid = await verifyOtpHash(otp, user.emailOtp);
        if (!isValid) {
            return res.status(400).json({ success: false, message: "Invalid OTP" });
        }

        if (!newPassword || newPassword.length < 8) {
            return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
        }

        const salt = await bcrypt.genSalt(12);
        const hashed = await bcrypt.hash(newPassword, salt);

        user.password = hashed;
        user.emailOtp = null;
        user.otpExpiry = null;
        // If it was unverified, resetting password via email verification also verifies it.
        user.emailVerified = true; 
        await user.save();

        res.json({ success: true, message: "Password reset successfully" });
    } catch (error) {
        console.error("Error resetting password:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = { forgotPassword, verifyOtp, resetPassword };

