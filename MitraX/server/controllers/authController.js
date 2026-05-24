import User from '../models/User.js';
import OTP from '../models/OTP.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import nodemailer from 'nodemailer';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const validateEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const validatePassword = (password) => {
  // At least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special character
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(password);
};

let transporter;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }
  return transporter;
};

export const generateToken = (res, userId) => {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });

  res.cookie('jwt', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000
  });
};

const buildOtpEmailHtml = (otp, purpose) => `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f9;padding:40px 20px">
    <tr><td align="center">
      <table width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%">
        <tr><td align="center" style="padding-bottom:24px">
          <table cellpadding="0" cellspacing="0"><tr><td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);border-radius:12px;padding:12px 24px">
            <span style="color:#fff;font-size:22px;font-weight:700;letter-spacing:-0.5px">✦ MitraX</span>
          </td></tr></table>
        </td></tr>
        <tr><td style="background:#ffffff;border-radius:16px;padding:40px 32px;box-shadow:0 4px 24px rgba(0,0,0,0.06)">
          <h1 style="margin:0 0 8px;font-size:22px;color:#1e293b;font-weight:700">${purpose === 'signup' ? 'Verify Your Email' : 'Reset Your Password'}</h1>
          <p style="margin:0 0 24px;font-size:14px;color:#64748b;line-height:1.6">
            ${purpose === 'signup' ? "Thanks for joining MitraX! Use the OTP below to verify your email address." : "We received a request to reset your MitraX password. Use the OTP below to proceed."}
          </p>
          <div style="background:#f8fafc;border:2px dashed #e2e8f0;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px">
            <p style="margin:0 0 8px;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:1.5px;font-weight:600">One-Time Password</p>
            <p style="margin:0;font-size:36px;font-weight:800;letter-spacing:8px;color:#6366f1;font-family:monospace">${otp}</p>
          </div>
          <table cellpadding="0" cellspacing="0" style="background:#fef2f2;border-radius:10px;padding:14px 18px;margin-bottom:24px;width:100%">
            <tr><td style="font-size:13px;color:#dc2626;line-height:1.5">
              <strong>⏱ Expires in 1 minute</strong> — This code is valid for a short period. Do not share it with anyone.
            </td></tr>
          </table>
          <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.6;text-align:center">
            If you didn't request this, you can safely ignore this email.<br>
            &copy; ${new Date().getFullYear()} MitraX. All rights reserved.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

export const sendSignupOTP = async (req, res) => {
  const { email, username } = req.body;
  try {
    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    const usernameExists = await User.findOne({ username });
    if (usernameExists) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Hash OTP before saving
    const otpHash = await bcrypt.hash(otp, 10);

    // Save to OTP model (replaces existing if any)
    await OTP.findOneAndDelete({ email });
    await OTP.create({ email, otp: otpHash });

    // Send email
    const mailOptions = {
      from: process.env.EMAIL_USER || 'noreply@mitrax.com',
      to: email,
      subject: 'Your MitraX Verification Code',
      html: buildOtpEmailHtml(otp, 'signup'),
      text: `Your MitraX email verification OTP is ${otp}. It will expire in 1 minute.`
    };

    if (process.env.EMAIL_USER && process.env.EMAIL_PASS && process.env.EMAIL_PASS !== 'your_app_password') {
      try {
        await getTransporter().sendMail(mailOptions);
      } catch (emailError) {
        console.log(`[Email send failed for ${email}]:`, emailError.message);
        console.log(`[Development OTP for ${email}]: ${otp}`);
      }
    } else {
      console.log(`[Development OTP for ${email}]: ${otp}`);
    }

    res.status(200).json({ message: 'OTP sent to your email' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const registerUser = async (req, res) => {
  const { name, username, email, password, otp } = req.body;

  try {
    if (!name || !username || !email || !password) {
      return res.status(400).json({ message: 'Please provide all required fields (name, username, email, password)' });
    }
    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }
    if (!validatePassword(password)) {
      return res.status(400).json({ message: 'Password must be at least 8 characters, include uppercase, lowercase, number, and special character' });
    }

    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Verify OTP using bcrypt compare
    const otpRecord = await OTP.findOne({ email });
    const isOtpValid = otpRecord && await bcrypt.compare(otp, otpRecord.otp) && otpRecord.expiresAt >= new Date();
    if (!isOtpValid) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      username,
      email,
      passwordHash
    });

    if (user) {
      // Delete OTP after successful registration
      await OTP.findOneAndDelete({ email });
      generateToken(res, user._id);
      res.status(201).json({
        _id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        avatarUrl: user.avatarUrl
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const loginUser = async (req, res) => {
  const { login, password } = req.body; // login can be email or username

  try {
    if (!login || !password) {
      return res.status(400).json({ message: 'Please provide both login and password' });
    }
    const user = await User.findOne({ $or: [{ email: login }, { username: login }] });
    
    if (user && (await bcrypt.compare(password, user.passwordHash))) {
      generateToken(res, user._id);
      res.status(200).json({
        _id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        avatarUrl: user.avatarUrl
      });
    } else {
      res.status(401).json({ message: 'Invalid credentials' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const googleAuth = async (req, res) => {
  const { access_token } = req.body;
  
  if (!access_token) {
    return res.status(400).json({ message: 'Access token is required' });
  }

  try {
    // Fetch user profile from Google using the access token
    const googleResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` }
    });

    if (!googleResponse.ok) {
      const errData = await googleResponse.json().catch(() => ({}));
      console.error('[Google Auth] userinfo fetch failed:', googleResponse.status, errData);
      return res.status(401).json({ message: 'Invalid Google token' });
    }

    const googleData = await googleResponse.json();
    const { name, email, picture } = googleData;

    if (!email) {
      return res.status(400).json({ message: 'Could not retrieve email from Google' });
    }

    let user = await User.findOne({ email });

    if (!user) {
      // Create new user if not exists
      const salt = await bcrypt.genSalt(10);
      const generatedPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8) + 'A1!';
      const passwordHash = await bcrypt.hash(generatedPassword, salt);

      // Ensure unique username
      let username = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') + Math.floor(Math.random() * 10000);
      const usernameExists = await User.findOne({ username });
      if (usernameExists) {
        username = username + Math.floor(Math.random() * 100);
      }

      user = await User.create({
        name: name || email.split('@')[0],
        email,
        username,
        passwordHash,
        avatarUrl: picture || ''
      });
    }

    generateToken(res, user._id);

    res.status(200).json({
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      avatarUrl: user.avatarUrl
    });
  } catch (error) {
    console.error('[Google Auth] Error:', error.message);
    res.status(500).json({ message: 'Google authentication failed: ' + error.message });
  }
};

export const logoutUser = (req, res) => {
  res.cookie('jwt', '', {
    httpOnly: true,
    expires: new Date(0)
  });
  res.status(200).json({ message: 'Logged out successfully' });
};

export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash');
    if (user) {
      res.status(200).json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const forgotPassword = async (req, res) => {
  const { email } = req.body;
  try {
    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'No user found with this email' });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = Date.now() + 60 * 1000; // 1 minute

    // Hash OTP before saving to DB
    const otpHash = await bcrypt.hash(otp, 10);
    user.resetPasswordOTP = otpHash;
    user.resetPasswordExpires = expires;
    await user.save();

    // Send email
    const mailOptions = {
      from: process.env.EMAIL_USER || 'noreply@mitrax.com',
      to: email,
      subject: 'Reset Your MitraX Password',
      html: buildOtpEmailHtml(otp, 'reset'),
      text: `Your password reset OTP is ${otp}. It will expire in 1 minute.`
    };

    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try {
        await getTransporter().sendMail(mailOptions);
      } catch (emailError) {
        console.log(`[Email send failed for ${email}]:`, emailError.message);
        console.log(`[Development OTP for ${email}]: ${otp}`);
      }
    } else {
      // For development when email isn't configured, log the OTP
      console.log(`[Development OTP for ${email}]: ${otp}`);
    }

    res.status(200).json({ message: 'OTP sent to your email' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const resetPassword = async (req, res) => {
  const { email, otp, newPassword } = req.body;
  try {
    if (!validatePassword(newPassword)) {
      return res.status(400).json({ message: 'Password must be at least 8 characters, include uppercase, lowercase, number, and special character' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'No user found with this email' });
    }

    if (!user.resetPasswordOTP || !(await bcrypt.compare(otp, user.resetPasswordOTP)) || user.resetPasswordExpires < Date.now()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.resetPasswordOTP = null;
    user.resetPasswordExpires = null;
    await user.save();

    res.status(200).json({ message: 'Password reset successful. You can now login.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
