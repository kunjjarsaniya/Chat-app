import { create } from 'zustand';
import { axiosInstance } from '../lib/axios';
import { getSocket } from '../lib/socket';
import { useAuthStore } from './useAuthStore';
import toast from 'react-hot-toast';

export const useChatStore = create((set, get) => ({
  conversations: [],
  selectedConversation: null,
  messages: [],
  isMessagesLoading: false,
  isConversationsLoading: false,
  hasMoreMessages: true,
  nextCursor: null,
  isSendingMessage: false,
  typingUsers: {},

  getConversations: async () => {
    set({ isConversationsLoading: true });
    try {
      const res = await axiosInstance.get('/conversations');
      set({ conversations: res.data });
    } catch {
      set({ conversations: [] });
    } finally {
      set({ isConversationsLoading: false });
    }
  },

  getOrCreateConversation: async (userId) => {
    try {
      const res = await axiosInstance.post(`/conversations/${userId}`);
      return res.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to start conversation');
      throw error;
    }
  },

  getMessages: async (conversationId, cursor) => {
    set({ isMessagesLoading: true });
    try {
      const params = cursor
        ? `?cursor=${cursor}&limit=30`
        : '?limit=30';
      const res = await axiosInstance.get(`/messages/${conversationId}${params}`);

      if (cursor) {
        set(state => ({
          messages: [...res.data.messages, ...state.messages],
          hasMoreMessages: res.data.hasMore,
          nextCursor: res.data.nextCursor,
          isMessagesLoading: false,
        }));
      } else {
        set({
          messages: res.data.messages,
          hasMoreMessages: res.data.hasMore,
          nextCursor: res.data.nextCursor,
          isMessagesLoading: false,
        });
      }
    } catch {
      set({ isMessagesLoading: false });
    }
  },

  sendMediaMessage: async (conversationId, file, caption = '', replyTo = null) => {
    set({ isSendingMessage: true });
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (caption) formData.append('caption', caption);
      if (replyTo) formData.append('replyTo', replyTo);
      const res = await axiosInstance.post(`/messages/${conversationId}/media`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      set(state => ({
        messages: [...state.messages, res.data],
        isSendingMessage: false,
      }));
      return res.data;
    } catch (error) {
      set({ isSendingMessage: false });
      toast.error(error.response?.data?.message || 'Failed to send media');
      throw error;
    }
  },

  reactToMessage: async (messageId, emoji) => {
    try {
      const res = await axiosInstance.post(`/messages/${messageId}/reactions`, { emoji });
      return res.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to react');
      throw error;
    }
  },

  deleteMessage: async (messageId) => {
    try {
      await axiosInstance.delete(`/messages/${messageId}`);
      set(state => ({
        messages: state.messages.filter(m => m._id !== messageId),
      }));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete message');
      throw error;
    }
  },

  deleteMessageForEveryone: async (messageId) => {
    try {
      await axiosInstance.delete(`/messages/${messageId}/everyone`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete message');
      throw error;
    }
  },

  forwardMessage: async (messageId, conversationId) => {
    try {
      const res = await axiosInstance.post(`/messages/${messageId}/forward`, { conversationId });
      return res.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to forward message');
      throw error;
    }
  },

  sendMessage: async (conversationId, content, replyTo = null) => {
    set({ isSendingMessage: true });
    try {
      const res = await axiosInstance.post(`/messages/${conversationId}`, { content, replyTo });
      set(state => ({
        messages: [...state.messages, res.data],
        isSendingMessage: false,
      }));
      return res.data;
    } catch (error) {
      set({ isSendingMessage: false });
      toast.error(error.response?.data?.message || 'Failed to send message');
      throw error;
    }
  },

  markAsRead: async (conversationId) => {
    try {
      await axiosInstance.put(`/conversations/${conversationId}/read`);
      set(state => ({
        conversations: state.conversations.map(c =>
          c._id === conversationId ? { ...c, unreadCount: 0 } : c
        ),
      }));
    } catch {
    }
  },

  subscribeToMessages: (conversationId) => {
    const socket = getSocket();
    if (!socket) return;

    socket.on('message:new', (message) => {
      if (message.conversationId === conversationId) {
        set(state => {
          if (state.messages.some(m => m._id === message._id)) return state;
          return { messages: [...state.messages, message] };
        });
      }

      set(state => ({
        conversations: state.conversations.map(c =>
          c._id === message.conversationId
            ? {
                ...c,
                lastMessage: message,
                lastMessageAt: message.createdAt,
                unreadCount: c._id === conversationId ? 0 : (c.unreadCount || 0) + 1
              }
            : c
        ),
      }));
    });

    socket.on('message:read', (data) => {
      if (data.conversationId === conversationId) {
        const currentUserId = useAuthStore.getState().authUser?._id;
        set(state => ({
          messages: state.messages.map(m => {
            const senderId = m.senderId?._id || m.senderId;
            if (senderId !== currentUserId) return m;
            return {
              ...m,
              readBy: [...(m.readBy || []), { userId: data.readBy, readAt: data.readAt }]
            };
          }),
        }));
      }
    });

    socket.on('message:delivered', (data) => {
      if (data.conversationId === conversationId) {
        const currentUserId = useAuthStore.getState().authUser?._id;
        set(state => ({
          messages: state.messages.map(m => {
            const senderId = m.senderId?._id || m.senderId;
            if (senderId !== currentUserId) return m;
            if ((m.deliveredTo || []).some(d => d.userId === data.userId)) return m;
            return {
              ...m,
              deliveredTo: [...(m.deliveredTo || []), { userId: data.userId, deliveredAt: new Date() }]
            };
          }),
        }));
      }
    });

    socket.on('message:reacted', (message) => {
      set(state => ({
        messages: state.messages.map(m =>
          m._id === message._id ? message : m
        ),
      }));
    });

    socket.on('message:deleted', (data) => {
      set(state => ({
        messages: state.messages.filter(m => m._id !== data.messageId),
      }));
    });

    socket.on('message:deleted-everyone', (data) => {
      set(state => ({
        messages: state.messages.map(m =>
          m._id === data.messageId ? { ...m, deletedForEveryone: true, content: '', mediaUrl: '', type: 'text' } : m
        ),
      }));
    });
  },

  unsubscribeFromMessages: (conversationId) => {
    const socket = getSocket();
    if (!socket) return;
    socket.off('message:new');
    socket.off('message:read');
    socket.off('message:delivered');
    socket.off('message:reacted');
    socket.off('message:deleted');
    socket.off('message:deleted-everyone');
  },

  subscribeToTyping: (conversationId) => {
    const socket = getSocket();
    if (!socket) return;

    socket.on('typing:start', (data) => {
      if (data.conversationId === conversationId) {
        set(state => ({
          typingUsers: { ...state.typingUsers, [data.userId]: data.username }
        }));
      }
    });

    socket.on('typing:stop', (data) => {
      if (data.conversationId === conversationId) {
        set(state => {
          const newTyping = { ...state.typingUsers };
          delete newTyping[data.userId];
          return { typingUsers: newTyping };
        });
      }
    });
  },

  unsubscribeFromTyping: (conversationId) => {
    const socket = getSocket();
    if (!socket) return;
    socket.off('typing:start');
    socket.off('typing:stop');
  },

  emitTypingStart: (conversationId) => {
    const socket = getSocket();
    if (!socket) return;
    socket.emit('typing:start', { conversationId });
  },

  emitTypingStop: (conversationId) => {
    const socket = getSocket();
    if (!socket) return;
    socket.emit('typing:stop', { conversationId });
  },

  joinConversationRooms: () => {
    const socket = getSocket();
    const { conversations } = get();
    if (!socket || conversations.length === 0) return;
    const ids = conversations.map(c => c._id);
    socket.emit('join-conversations', ids);
  },

  setSelectedConversation: (conversation) => {
    set({ selectedConversation: conversation });
  },

  resetChat: () => {
    set({
      selectedConversation: null,
      messages: [],
      hasMoreMessages: true,
      nextCursor: null,
      typingUsers: {},
    });
  },
}));
