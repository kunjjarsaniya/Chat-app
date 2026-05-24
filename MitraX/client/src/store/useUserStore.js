import { create } from 'zustand';
import { axiosInstance } from '../lib/axios';
import toast from 'react-hot-toast';

export const useUserStore = create((set) => ({
  updatingProfile: false,
  isCheckingUsername: false,
  usernameAvailable: null,
  searchedUsers: [],
  isSearchingUsers: false,

  updateProfile: async (formData) => {
    set({ updatingProfile: true });
    try {
      const res = await axiosInstance.put('/users/me', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Profile updated successfully');
      return res.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to update profile';
      toast.error(msg);
      throw error;
    } finally {
      set({ updatingProfile: false });
    }
  },

  checkUsername: async (username) => {
    if (!username || username.length < 3) {
      set({ usernameAvailable: null });
      return;
    }
    set({ isCheckingUsername: true });
    try {
      const res = await axiosInstance.get(`/users/check-username/${username}`);
      set({ usernameAvailable: res.data.available });
    } catch {
      // Username availability is advisory; reset on failure.
      set({ usernameAvailable: null });
    } finally {
      set({ isCheckingUsername: false });
    }
  },

  searchUsers: async (query) => {
    if (!query || query.trim().length < 1) {
      set({ searchedUsers: [] });
      return;
    }
    set({ isSearchingUsers: true });
    try {
      const res = await axiosInstance.get(`/users/search?q=${encodeURIComponent(query)}`);
      set({ searchedUsers: res.data });
    } catch {
      // Search is optional; clear stale results on failure.
      set({ searchedUsers: [] });
    } finally {
      set({ isSearchingUsers: false });
    }
  },

  clearSearch: () => {
    set({ searchedUsers: [], isSearchingUsers: false });
  },

  resetUsernameCheck: () => {
    set({ usernameAvailable: null });
  },
}));
