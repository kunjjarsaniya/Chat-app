import { create } from 'zustand';
import { io } from 'socket.io-client';
import { persist } from 'zustand/middleware';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { getApiErrorMessage } from '../lib/utils';

const BASE_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";

export const useAuthStore = create(
  persist(
    (set) => ({
      authUser: null,
      isCheckingAuth: true,
      onlineUsers: [],
      socket: null,

      connectSocket: () => {
        const { authUser } = useAuthStore.getState();
        if (!authUser || useAuthStore.getState().socket?.connected) return;

        const socket = io(BASE_URL, {
          query: {
            userId: authUser._id,
          },
          withCredentials: true,
        });
        socket.connect();

        set({ socket: socket });

        socket.on("getOnlineUsers", (userIds) => {
          set({ onlineUsers: userIds });
        });
      },

      disconnectSocket: () => {
        if (useAuthStore.getState().socket?.connected) {
          useAuthStore.getState().socket.disconnect();
        }
        set({ socket: null, onlineUsers: [] });
      },

      checkAuth: async () => {
        try {
          const { data } = await api.get('/auth/check-auth');
          set({ authUser: data.user });
          useAuthStore.getState().connectSocket();
        } catch { 
          set({ authUser: null }); 
          useAuthStore.getState().disconnectSocket();
        }
        finally { set({ isCheckingAuth: false }); }
      },

      login: async (credentials) => {
        const { data } = await api.post('/auth/login', credentials);
        set({ authUser: data.user });
        useAuthStore.getState().connectSocket();
      },

      signup: async (payload) => {
        const { data } = await api.post('/auth/signup', payload);
        set({ authUser: data.user });
        useAuthStore.getState().connectSocket();
      },

      loginWithGoogle: async (credential) => {
        const { data } = await api.post('/auth/google', { token: credential });
        set({ authUser: data.user });
        useAuthStore.getState().connectSocket();
      },

      logout: async () => {
        await api.post('/auth/logout');
        set({ authUser: null });
        useAuthStore.getState().disconnectSocket();
      },

      updateProfile: async (body) => {
        try {
          const { data } = await api.put('/auth/update-profile', body);
          if (data.success) {
            set({ authUser: data.user });
            toast.success(data.message || 'Profile updated successfully');
          }
        } catch (error) {
          toast.error(getApiErrorMessage(error, 'Failed to update profile'));
          throw error;
        }
      },

      updateUser: (updates) => set((s) => ({ authUser: { ...s.authUser, ...updates } })),
    }),
    { name: 'mitrax-auth', partialize: (s) => ({ authUser: s.authUser }) }
  )
);
