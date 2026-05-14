// pages/OtpVerifyPage.jsx — Email OTP verification screen
import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../lib/api';

const OTP_LENGTH = 6;

export default function OtpVerifyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || '';
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const inputs = useRef([]);

  // Countdown timer for resend
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleChange = (index, value) => {
    if (!/^\d?$/.test(value)) return; // digits only
    const next = [...otp];
    next[index] = value;
    setOtp(next);
    if (value && index < OTP_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!text) return;
    const next = [...otp];
    text.split('').forEach((ch, i) => { next[i] = ch; });
    setOtp(next);
    inputs.current[Math.min(text.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerify = async (e) => {
    e?.preventDefault();
    const code = otp.join('');
    if (code.length < OTP_LENGTH) { toast.error('Enter the full 6-digit code'); return; }
    setIsVerifying(true);
    try {
      const { data } = await api.post('/auth/verify-otp', { email, otp: code });
      if (data.success) {
        toast.success('Email verified! Welcome to MitraX 🎉');
        navigate('/', { replace: true });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired OTP');
      setOtp(Array(OTP_LENGTH).fill(''));
      inputs.current[0]?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    setIsResending(true);
    try {
      await api.post('/auth/send-otp', { email });
      toast.success('New OTP sent to your email');
      setCountdown(60);
      setOtp(Array(OTP_LENGTH).fill(''));
      inputs.current[0]?.focus();
    } catch {
      toast.error('Failed to resend OTP');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--wa-bg-app)',
        padding: '24px',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        style={{
          background: 'var(--wa-bg-panel)',
          borderRadius: '20px',
          padding: '40px 32px',
          width: '100%',
          maxWidth: '420px',
          boxShadow: '0 24px 48px rgba(0,0,0,0.3)',
          textAlign: 'center',
        }}
      >
        {/* Icon */}
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'var(--wa-green)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px',
          }}
        >
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
            <polyline points="22,6 12,13 2,6" />
          </svg>
        </div>

        <h1 style={{ color: 'var(--wa-text-primary)', fontSize: '1.5rem', fontWeight: 700, marginBottom: 8 }}>
          Verify your email
        </h1>
        <p style={{ color: 'var(--wa-text-secondary)', fontSize: '0.9rem', marginBottom: 32, lineHeight: 1.6 }}>
          We sent a 6-digit code to<br />
          <strong style={{ color: 'var(--wa-green)' }}>{email || 'your email'}</strong>
        </p>

        {/* OTP inputs */}
        <form onSubmit={handleVerify}>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 28 }}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={(el) => (inputs.current[i] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onPaste={i === 0 ? handlePaste : undefined}
                style={{
                  width: 48,
                  height: 56,
                  borderRadius: 12,
                  border: `2px solid ${digit ? 'var(--wa-green)' : 'var(--wa-border)'}`,
                  background: 'var(--wa-bg-input)',
                  color: 'var(--wa-text-primary)',
                  fontSize: '1.4rem',
                  fontWeight: 700,
                  textAlign: 'center',
                  outline: 'none',
                  transition: 'border-color 150ms ease',
                }}
                autoFocus={i === 0}
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={isVerifying || otp.join('').length < OTP_LENGTH}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: 12,
              background: 'var(--wa-green)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '1rem',
              border: 'none',
              cursor: isVerifying ? 'not-allowed' : 'pointer',
              opacity: isVerifying || otp.join('').length < OTP_LENGTH ? 0.6 : 1,
              transition: 'opacity 150ms ease',
            }}
          >
            {isVerifying ? 'Verifying…' : 'Verify Email'}
          </button>
        </form>

        {/* Resend */}
        <div style={{ marginTop: 20, color: 'var(--wa-text-muted)', fontSize: '0.875rem' }}>
          {countdown > 0 ? (
            <span>Resend code in <strong style={{ color: 'var(--wa-text-primary)' }}>{countdown}s</strong></span>
          ) : (
            <button
              onClick={handleResend}
              disabled={isResending}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--wa-green)',
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: '0.875rem',
              }}
            >
              {isResending ? 'Sending…' : 'Resend OTP'}
            </button>
          )}
        </div>

        <button
          onClick={() => navigate('/login')}
          style={{
            marginTop: 16,
            background: 'none',
            border: 'none',
            color: 'var(--wa-text-muted)',
            fontSize: '0.8rem',
            cursor: 'pointer',
          }}
        >
          ← Back to Login
        </button>
      </motion.div>
    </div>
  );
}
