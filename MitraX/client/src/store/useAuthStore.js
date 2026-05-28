import { create } from 'zustand';
import { axiosInstance } from '../lib/axios';
import toast from 'react-hot-toast';

export const useAuthStore = create((set) => ({
  authUser: null,
  isCheckingAuth: true,
  isLoggingIn: false,
  isRegistering: false,
  isSendingOTP: false,
  isResettingPassword: false,

  checkAuth: async () => {
    try {
      const res = await axiosInstance.get('/auth/me');
      set({ authUser: res.data });
    } catch {
      set({ authUser: null });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  sendSignupOTP: async (data) => {
    set({ isSendingOTP: true });
    try {
      const res = await axiosInstance.post('/auth/send-signup-otp', data);
      toast.success(res.data.message);
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send OTP');
      return false;
    } finally {
      set({ isSendingOTP: false });
    }
  },

  register: async (data) => {
    set({ isRegistering: true });
    try {
      const res = await axiosInstance.post('/auth/register', data);
      set({ authUser: res.data });
      toast.success('Account created successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      set({ isRegistering: false });
    }
  },

  login: async (data) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post('/auth/login', data);
      set({ authUser: res.data });
      toast.success('Logged in successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
    } finally {
      set({ isLoggingIn: false });
    }
  },

  googleLogin: async (access_token) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post('/auth/google', { access_token });
      set({ authUser: res.data });
      toast.success('Google Login successful');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Google Login failed');
    } finally {
      set({ isLoggingIn: false });
    }
  },

  forgotPassword: async (email) => {
    set({ isSendingOTP: true });
    try {
      const res = await axiosInstance.post('/auth/forgot-password', { email });
      toast.success(res.data.message);
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send OTP');
      return false;
    } finally {
      set({ isSendingOTP: false });
    }
  },

  resetPassword: async (data) => {
    set({ isResettingPassword: true });
    try {
      const res = await axiosInstance.post('/auth/reset-password', data);
      toast.success(res.data.message);
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Password reset failed');
      return false;
    } finally {
      set({ isResettingPassword: false });
    }
  },

  logout: async () => {
    try {
      await axiosInstance.post('/auth/logout');
      set({ authUser: null });
      toast.success('Logged out successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Logout failed');
    }
  },

  deleteAccount: async () => {
    try {
      await axiosInstance.delete('/users/me');
      set({ authUser: null });
      toast.success('Account deleted successfully');
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete account');
      return false;
    }
  },

  updateCounts: (followersCount, followingCount) => {
    set(state => ({
      authUser: state.authUser ? { ...state.authUser, followersCount, followingCount } : null
    }));
  }
}));
