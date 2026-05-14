import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { Link } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useGoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';
import AuthLayout from '../components/layout/AuthLayout';

const Login = () => {
  const [formData, setFormData] = useState({
    login: '',
    password: ''
  });
  
  const { login, googleLogin, isLoggingIn } = useAuthStore();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.login.trim()) return toast.error('Please enter your email or username');
    if (!formData.password) return toast.error('Please enter your password');
    login(formData);
  };

  const gLogin = useGoogleLogin({
    onSuccess: (codeResponse) => {
      googleLogin(codeResponse.access_token);
    },
    onError: (error) => toast.error('Google Login Failed')
  });

  return (
    <AuthLayout 
      title="MitraX Connect" 
      subtitle="Unleash your social potential with MitraX's secure and animated chat platform."
    >
      <div className="text-center mb-10 lg:text-left">
        <h2 className="text-3xl font-bold text-text-primary mb-2">Sign in</h2>
        <p className="text-text-secondary">Welcome back! Please enter your details.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="space-y-1">
          <label className="text-sm font-medium text-text-primary pl-1">Email or Username</label>
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-tertiary group-focus-within:text-brand transition-colors">
              <Mail size={18} />
            </div>
            <input
              type="text"
              placeholder="Enter your email or username"
              className="input-field pl-12"
              value={formData.login}
              onChange={(e) => setFormData({ ...formData, login: e.target.value.toLowerCase() })}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between pl-1 pr-1">
            <label className="text-sm font-medium text-text-primary">Password</label>
            <Link to="/forgot-password" className="text-sm text-brand font-medium hover:text-brand-dark transition-colors">Forgot password?</Link>
          </div>
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-tertiary group-focus-within:text-brand transition-colors">
              <Lock size={18} />
            </div>
            <input
              type="password"
              placeholder="Enter your password"
              className="input-field pl-12"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            />
          </div>
        </div>

        <motion.button 
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          type="submit" 
          className="btn-primary flex items-center justify-center gap-2 mt-8"
          disabled={isLoggingIn}
        >
          {isLoggingIn ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            'Sign in'
          )}
        </motion.button>
      </form>

      <div className="mt-8 relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-200"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-4 bg-white text-text-tertiary">or</span>
        </div>
      </div>

      <div className="mt-8 flex justify-center">
        <motion.button
          whileHover={{ scale: 1.02, backgroundColor: '#f9fafb' }}
          whileTap={{ scale: 0.98 }}
          onClick={() => gLogin()}
          type="button"
          className="w-full flex items-center justify-center gap-3 bg-white border border-gray-200 text-gray-700 font-medium py-2.5 rounded-xl shadow-sm transition-all"
        >
          <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-5 h-5" />
          Sign in with Google
        </motion.button>
      </div>

      <p className="text-center text-text-secondary mt-10 text-sm">
        Are you new?{' '}
        <Link to="/register" className="text-brand hover:text-brand-dark font-semibold transition-colors">
          Create an Account
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
