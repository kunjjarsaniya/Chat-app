import { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Key, Loader2, ArrowLeft, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import AuthLayout from '../components/layout/AuthLayout';
import toast from 'react-hot-toast';

const ForgotPassword = () => {
  const [step, setStep] = useState(1); // 1: Email, 2: OTP & New Password
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const { forgotPassword, resetPassword, isSendingOTP, isResettingPassword } = useAuthStore();
  const navigate = useNavigate();

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email format');
      return;
    }
    const success = await forgotPassword(email);
    if (success) {
      setStep(2);
      startCooldown();
    }
  };

  const startCooldown = () => {
    setResendCooldown(60);
    const timer = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    // Validate password
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(newPassword)) {
      toast.error('Password must be at least 8 characters, include uppercase, lowercase, number, and special character');
      return;
    }
    
    const success = await resetPassword({ email, otp, newPassword });
    if (success) {
      navigate('/login');
    }
  };

  return (
    <AuthLayout 
      title="MitraX Connect" 
      subtitle="Reset your password securely and get back to connecting with friends."
    >
      <div className="mb-8 text-center lg:text-left">
        <p className="section-kicker mb-2">Account recovery</p>
        <h2 className="mb-2 text-3xl font-bold text-text-primary">Reset Password</h2>
        <p className="text-sm leading-6 text-text-secondary">
          {step === 1 ? "Enter your email to receive an OTP." : "Enter the OTP and your new password."}
        </p>
      </div>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.form 
            key="step1"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            onSubmit={handleSendOTP} 
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1">
              <label className="text-sm font-medium text-text-primary pl-1">Email</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-tertiary group-focus-within:text-brand transition-colors">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  placeholder="name@example.com"
                  className="input-field pl-12"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <motion.button 
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.14 }}
              type="submit" 
              className="btn-primary flex items-center justify-center gap-2 mt-6"
              disabled={isSendingOTP}
            >
              {isSendingOTP ? <Loader2 className="animate-spin" size={20} /> : 'Send OTP'}
            </motion.button>
          </motion.form>
        )}

        {step === 2 && (
          <motion.form 
            key="step2"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            onSubmit={handleResetPassword} 
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1">
              <label className="text-sm font-medium text-text-primary pl-1">Enter OTP</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-tertiary group-focus-within:text-brand transition-colors">
                  <Key size={18} />
                </div>
                <input
                  type="text"
                  placeholder="6-digit OTP"
                  className="input-field pl-12 tracking-widest font-mono"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-text-primary pl-1">New Password</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-tertiary group-focus-within:text-brand transition-colors">
                  <Lock size={18} />
                </div>
                <input
                  type="password"
                  placeholder="Minimum 8 characters, Strong"
                  className="input-field pl-12"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>

            <motion.button 
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.14 }}
              type="submit" 
              className="btn-primary flex items-center justify-center gap-2"
              disabled={isResettingPassword}
            >
              {isResettingPassword ? <Loader2 className="animate-spin" size={20} /> : 'Reset Password'}
            </motion.button>

            <div className="text-center mt-4">
              <p className="text-sm text-text-tertiary">
                Didn't receive the code?{' '}
                <button
                  type="button"
                  disabled={resendCooldown > 0 || isSendingOTP}
                  onClick={handleSendOTP}
                  className={`font-semibold ${resendCooldown > 0 ? 'text-text-tertiary cursor-not-allowed' : 'text-brand hover:text-brand-dark'}`}
                >
                  {resendCooldown > 0 ? (
                    <><RefreshCw size={14} className="inline mr-1 animate-spin" />Resend in {resendCooldown}s</>
                  ) : 'Resend OTP'}
                </button>
              </p>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="mt-8 flex justify-center">
        <Link to="/login" className="flex items-center rounded-2xl px-3 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-muted hover:text-brand">
          <ArrowLeft size={16} className="mr-2" /> Back to login
        </Link>
      </div>
    </AuthLayout>
  );
};

export default ForgotPassword;
