// store/useNotifStore.js — Notification Zustand store
import { create } from 'zustand';
import api from '../lib/api';
import toast from 'react-hot-toast';

export const useNotifStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async () => {
    set({ isLoading: true });
    try {
      const { data } = await api.get('/notifications');
      if (data.success) {
        const notifs = data.notifications || [];
        const unread = notifs.filter((n) => !n.read).length;
        set({ notifications: notifs, unreadCount: unread });
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  markRead: async (notifId) => {
    try {
      await api.put(`/notifications/${notifId}/read`);
      set((s) => ({
        notifications: s.notifications.map((n) =>
          n._id === notifId ? { ...n, read: true } : n,
        ),
        unreadCount: Math.max(0, s.unreadCount - 1),
      }));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  },

  markAllRead: async () => {
    try {
      await api.put('/notifications/read-all');
      set((s) => ({
        notifications: s.notifications.map((n) => ({ ...n, read: true })),
        unreadCount: 0,
      }));
    } catch (err) {
      toast.error('Failed to mark all notifications as read');
    }
  },

  addNotification: (notif) => {
    set((s) => ({
      notifications: [notif, ...s.notifications],
      unreadCount: s.unreadCount + 1,
    }));
  },

  clearAll: () => set({ notifications: [], unreadCount: 0 }),
}));
