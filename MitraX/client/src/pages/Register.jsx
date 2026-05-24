import { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { Link } from 'react-router-dom';
import { Mail, Lock, User, AtSign, Loader2, ArrowLeft, ShieldCheck, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';
import AuthLayout from '../components/layout/AuthLayout';

const Register = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    otp: ''
  });
  
  const { register, googleLogin, sendSignupOTP, isRegistering, isSendingOTP } = useAuthStore();
  const [resendCooldown, setResendCooldown] = useState(0);

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return toast.error('Please enter your full name');
    if (!formData.username.trim() || formData.username.length < 3) return toast.error('Username must be at least 3 characters');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) return toast.error('Please enter a valid email format');
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(formData.password)) {
      return toast.error('Password must be at least 8 characters, include uppercase, lowercase, number, and special character');
    }
    
    const success = await sendSignupOTP({ email: formData.email, username: formData.username });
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

  const handleRegister = (e) => {
    e.preventDefault();
    if (!formData.otp || formData.otp.length !== 6) {
      return toast.error('Please enter a valid 6-digit OTP');
    }
    register(formData);
  };

  const gLogin = useGoogleLogin({
    onSuccess: (codeResponse) => {
      googleLogin(codeResponse.access_token);
    },
    onError: () => toast.error('Google Registration Failed')
  });

  const slideVariants = {
    initial: { x: 12, opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: -12, opacity: 0 }
  };

  return (
    <AuthLayout 
      title="MitraX Connect" 
      subtitle="Join a secure, beautifully animated social network. Create your account and start connecting."
    >
      <div className="text-center mb-8 lg:text-left">
        <h2 className="text-3xl font-bold text-text-primary mb-2">
          {step === 1 ? 'Create an account' : 'Verify Email'}
        </h2>
        <p className="text-text-secondary text-sm">
          {step === 1 
            ? 'Join MitraX to start connecting privately' 
            : `We've sent a 6-digit code to ${formData.email}. It expires in 1 minute.`}
        </p>
      </div>

      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.form 
            key="step1"
            variants={slideVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onSubmit={handleSendOTP} 
            className="space-y-4" 
            noValidate
          >
            <div className="space-y-1">
              <label className="text-sm font-medium text-text-primary pl-1">Full Name</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-tertiary group-focus-within:text-brand transition-colors">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  className="input-field pl-12"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-text-primary pl-1">Username</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-tertiary group-focus-within:text-brand transition-colors">
                  <AtSign size={18} />
                </div>
                <input
                  type="text"
                  placeholder="e.g. johndoe007"
                  className="input-field pl-12"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase() })}
                />
              </div>
            </div>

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
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-text-primary pl-1">Password</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-tertiary group-focus-within:text-brand transition-colors">
                  <Lock size={18} />
                </div>
                <input
                  type="password"
                  placeholder="Minimum 8 characters"
                  className="input-field pl-12"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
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
              {isSendingOTP ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>Next Step <RefreshCw size={18} className="ml-1" /></>
              )}
            </motion.button>
          </motion.form>
        ) : (
          <motion.form 
            key="step2"
            variants={slideVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onSubmit={handleRegister} 
            className="space-y-6"
          >
            <div className="space-y-1">
              <label className="text-sm font-medium text-text-primary pl-1">Verification Code</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-tertiary group-focus-within:text-brand transition-colors">
                  <ShieldCheck size={18} />
                </div>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit OTP"
                  className="input-field pl-12 tracking-[0.5em] font-mono text-lg"
                  value={formData.otp}
                  onChange={(e) => setFormData({ ...formData, otp: e.target.value.replace(/\D/g, '') })}
                />
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <motion.button 
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.14 }}
              type="submit" 
                className="btn-primary flex items-center justify-center gap-2"
                disabled={isRegistering}
              >
                {isRegistering ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  'Complete Registration'
                )}
              </motion.button>

              <button 
                type="button"
                onClick={() => setStep(1)}
                className="flex items-center justify-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors py-2"
              >
                <ArrowLeft size={16} /> Edit Details
              </button>
            </div>

            <div className="text-center mt-4">
              <p className="text-sm text-text-tertiary">
                Didn't receive the code?{' '}
                <button
                  type="button"
                  disabled={resendCooldown > 0 || isSendingOTP}
                  onClick={handleSendOTP}
                  className={`font-semibold ${resendCooldown > 0 ? 'text-text-tertiary cursor-not-allowed' : 'text-brand hover:text-brand-dark'}`}
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </p>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {step === 1 && (
        <>
          <div className="mt-8 relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-surface text-text-tertiary">or register with</span>
            </div>
          </div>

          <div className="mt-8 flex justify-center">
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.14 }}
              onClick={() => gLogin()}
              type="button"
              className="w-full flex items-center justify-center gap-3 bg-surface/90 border border-border text-text-primary font-semibold py-2.5 rounded-xl shadow-sm transition-all duration-150 hover:bg-surface"
            >
              <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-5 h-5" />
              Sign up with Google
            </motion.button>
          </div>
        </>
      )}

      <p className="text-center text-text-secondary mt-8 text-sm">
        Already have an account?{' '}
        <Link to="/login" className="text-brand hover:text-brand-dark font-semibold transition-colors">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
