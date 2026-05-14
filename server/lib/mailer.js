// server/lib/mailer.js — Nodemailer email service
const nodemailer = require('nodemailer');

// ────────────────────────────────────────────────────────────
// Transport — uses SMTP env vars (Gmail / SendGrid / any SMTP)
// ────────────────────────────────────────────────────────────
const createTransport = () => {
    // SendGrid shortcut
    if (process.env.SENDGRID_API_KEY) {
        return nodemailer.createTransport({
            host: 'smtp.sendgrid.net',
            port: 587,
            auth: {
                user: 'apikey',
                pass: process.env.SENDGRID_API_KEY,
            },
        });
    }

    // Generic SMTP (Gmail / Brevo / Mailgun / etc.)
    return nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '587', 10),
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });
};

let _transport = null;
const getTransport = () => {
    if (!_transport) _transport = createTransport();
    return _transport;
};

// ────────────────────────────────────────────────────────────
// Core send helper
// ────────────────────────────────────────────────────────────
const sendEmail = async ({ to, subject, html, text }) => {
    const transporter = getTransport();
    const from = `"MitraX" <${process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@mitrax.app'}>`;
    await transporter.sendMail({ from, to, subject, html, text });
};

// ────────────────────────────────────────────────────────────
// Pre-built templates
// ────────────────────────────────────────────────────────────

/**
 * Send a 6-digit OTP for email verification.
 * @param {string} email - Recipient email
 * @param {string} otp   - Plain text OTP
 */
const sendOtpEmail = async (email, otp) => {
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <style>
    body { font-family: 'Inter', Arial, sans-serif; background: #111B21; color: #E9EDEF; margin: 0; padding: 0; }
    .container { max-width: 480px; margin: 40px auto; background: #1F2C34; border-radius: 16px; padding: 40px 32px; }
    .logo { text-align: center; margin-bottom: 24px; }
    .logo span { font-size: 1.5rem; font-weight: 700; color: #00A884; }
    h1 { font-size: 1.25rem; color: #E9EDEF; text-align: center; margin-bottom: 8px; }
    p { color: #8696A0; line-height: 1.6; text-align: center; margin-bottom: 24px; }
    .otp-box { background: #0B141A; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px; }
    .otp { font-size: 2.5rem; font-weight: 700; letter-spacing: 0.4em; color: #00A884; }
    .expiry { font-size: 0.8rem; color: #667781; text-align: center; }
    .footer { text-align: center; margin-top: 32px; font-size: 0.75rem; color: #667781; }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo"><span>MitraX</span></div>
    <h1>Verify your email address</h1>
    <p>Use the code below to verify your email. It expires in <strong style="color:#E9EDEF">10 minutes</strong>.</p>
    <div class="otp-box">
      <div class="otp">${otp}</div>
    </div>
    <p class="expiry">Never share this code with anyone.<br/>MitraX will never ask for your OTP.</p>
    <div class="footer">© ${new Date().getFullYear()} MitraX · Private Messaging</div>
  </div>
</body>
</html>`;

    await sendEmail({
        to: email,
        subject: `${otp} is your MitraX verification code`,
        html,
        text: `Your MitraX verification code is: ${otp}\n\nExpires in 10 minutes. Never share this code.`,
    });
};

/**
 * Send a password reset link.
 * @param {string} email     - Recipient email
 * @param {string} resetUrl  - Full URL with token
 */
const sendPasswordResetEmail = async (email, resetUrl) => {
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <style>
    body { font-family: 'Inter', Arial, sans-serif; background: #111B21; color: #E9EDEF; margin: 0; padding: 0; }
    .container { max-width: 480px; margin: 40px auto; background: #1F2C34; border-radius: 16px; padding: 40px 32px; }
    .logo { text-align: center; margin-bottom: 24px; }
    .logo span { font-size: 1.5rem; font-weight: 700; color: #00A884; }
    h1 { font-size: 1.25rem; color: #E9EDEF; text-align: center; margin-bottom: 8px; }
    p { color: #8696A0; line-height: 1.6; text-align: center; margin-bottom: 24px; }
    .btn { display: block; width: fit-content; margin: 0 auto; background: #00A884; color: #fff; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: 700; }
    .footer { text-align: center; margin-top: 32px; font-size: 0.75rem; color: #667781; }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo"><span>MitraX</span></div>
    <h1>Reset your password</h1>
    <p>We received a request to reset your password. Click the button below — this link expires in <strong style="color:#E9EDEF">15 minutes</strong>.</p>
    <a href="${resetUrl}" class="btn">Reset Password</a>
    <p style="margin-top:24px;font-size:0.8rem">If you didn't request a reset, you can safely ignore this email.</p>
    <div class="footer">© ${new Date().getFullYear()} MitraX · Private Messaging</div>
  </div>
</body>
</html>`;

    await sendEmail({
        to: email,
        subject: 'Reset your MitraX password',
        html,
        text: `Reset your MitraX password: ${resetUrl}\n\nExpires in 15 minutes.`,
    });
};

module.exports = { sendEmail, sendOtpEmail, sendPasswordResetEmail };
