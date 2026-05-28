import { create } from 'zustand';
import { axiosInstance } from '../lib/axios';
import { connectSocket, getSocket } from '../lib/socket';
import { useAuthStore } from './useAuthStore';
import toast from 'react-hot-toast';

// Configurable time limit matching server (15 minutes)
const EDIT_TIME_LIMIT_MS = 15 * 60 * 1000;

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
  editingMessage: null, // Currently editing message
  isSidebarCollapsed: false,
  chatDisabled: false,

  toggleSidebarCollapsed: () => set(state => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ isSidebarCollapsed: collapsed }),

  // Track processed message IDs to prevent duplicate socket events
  // Capped at 500 to prevent memory leak in long sessions
  _processedMessageIds: new Set(),

  _addToProcessed: (set, id) => {
    const newSet = new Set(set);
    newSet.add(id);
    if (newSet.size > 500) {
      const arr = [...newSet];
      return new Set(arr.slice(arr.length - 200));
    }
    return newSet;
  },

  getConversations: async () => {
    set({ isConversationsLoading: true });
    try {
      const res = await axiosInstance.get('/conversations');
      set({ conversations: res.data });
      const activeId = get().selectedConversation?._id;
      if (activeId) {
        const conv = res.data.find(c => c._id === activeId);
        if (conv) set({ selectedConversation: conv });
      }
      get().joinConversationRooms();
    } catch {
      // Keep the list empty when conversations cannot load.
      set({ conversations: [] });
    } finally {
      set({ isConversationsLoading: false });
    }
  },

  pinConversation: async (conversationId) => {
    try {
      const res = await axiosInstance.put(`/conversations/${conversationId}/pin`);
      set(state => {
        const conversations = state.conversations.map(c =>
          c._id === conversationId ? { ...c, isPinned: res.data.pinned } : c
        );
        // Re-sort
        const sorted = [...conversations].sort((a, b) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          const aTime = a.lastMessageAt ? new Date(a.lastMessageAt) : new Date(a.createdAt);
          const bTime = b.lastMessageAt ? new Date(b.lastMessageAt) : new Date(b.createdAt);
          return bTime - aTime;
        });
        return { conversations: sorted };
      });
      toast.success(res.data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to pin conversation');
    }
  },

  muteConversation: async (conversationId) => {
    try {
      const res = await axiosInstance.put(`/conversations/${conversationId}/mute`);
      set(state => ({
        conversations: state.conversations.map(c =>
          c._id === conversationId ? { ...c, isMuted: res.data.muted } : c
        )
      }));
      toast.success(res.data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to mute conversation');
    }
  },

  setDisappearingDuration: async (conversationId, duration) => {
    try {
      const res = await axiosInstance.put(`/conversations/${conversationId}/disappearing`, { duration });
      set(state => ({
        conversations: state.conversations.map(c =>
          c._id === conversationId ? { ...c, disappearingDuration: res.data.disappearingDuration } : c
        )
      }));
      toast.success(res.data.message);
      return res.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update disappearing messages');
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
    const conv = get().conversations.find(c => c._id === conversationId);
    set({
      isMessagesLoading: true,
      selectedConversation: conv || { _id: conversationId }
    });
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
        // Reset dedup set on fresh load
        const newIds = new Set(res.data.messages.map(m => m._id));
        set({
          messages: res.data.messages,
          hasMoreMessages: res.data.hasMore,
          nextCursor: res.data.nextCursor,
          isMessagesLoading: false,
          _processedMessageIds: newIds,
        });
      }
    } catch {
      // Message fetch errors leave the existing conversation state intact.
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

      // Add to dedup set so socket handler skips it
      set(state => {
        const newIds = state._addToProcessed(state._processedMessageIds, res.data._id);
        if (state.messages.some(m => m._id === res.data._id)) {
          return {
            isSendingMessage: false,
            _processedMessageIds: newIds,
          };
        }
        return {
          messages: [...state.messages, res.data],
          isSendingMessage: false,
          _processedMessageIds: newIds,
        };
      });
      return res.data;
    } catch (error) {
      set({ isSendingMessage: false });
      toast.error(error.response?.data?.message || 'Failed to send media');
      throw error;
    }
  },

  // ─── EDIT MESSAGE ────────────────────────────────────────────
  editMessage: async (messageId, content) => {
    const { messages } = get();
    const original = messages.find(m => m._id === messageId);
    if (!original) return;

    // Optimistic update
    set(state => ({
      messages: state.messages.map(m =>
        m._id === messageId
          ? { ...m, content, editedAt: new Date().toISOString() }
          : m
      ),
      editingMessage: null,
    }));

    try {
      await axiosInstance.put(`/messages/${messageId}`, { content });
    } catch (error) {
      // Rollback on failure
      set(state => ({
        messages: state.messages.map(m =>
          m._id === messageId
            ? { ...m, content: original.content, editedAt: original.editedAt }
            : m
        ),
      }));
      toast.error(error.response?.data?.message || 'Failed to edit message');
      throw error;
    }
  },

  setEditingMessage: (message) => {
    set({ editingMessage: message });
  },

  cancelEditing: () => {
    set({ editingMessage: null });
  },

  canEditMessage: (message) => {
    const currentUserId = useAuthStore.getState().authUser?._id;
    const senderId = message.senderId?._id || message.senderId;
    if (senderId !== currentUserId) return false;
    if (message.deletedForEveryone) return false;
    if (message.type !== 'text') return false;
    const age = Date.now() - new Date(message.createdAt).getTime();
    return age <= EDIT_TIME_LIMIT_MS;
  },

  // ─── REACTIONS (Optimistic) ──────────────────────────────────
  reactToMessage: async (messageId, emoji) => {
    const currentUserId = useAuthStore.getState().authUser?._id;
    const { messages } = get();
    const original = messages.find(m => m._id === messageId);
    if (!original) return;

    // Compute optimistic reaction update
    const oldReactions = [...(original.reactions || [])];
    let newReactions = [...oldReactions];
    const existingIndex = newReactions.findIndex(
      r => (r.userId?._id || r.userId) === currentUserId
    );

    if (existingIndex > -1) {
      if (newReactions[existingIndex].emoji === emoji) {
        newReactions.splice(existingIndex, 1);
      } else {
        newReactions[existingIndex] = { ...newReactions[existingIndex], emoji };
      }
    } else {
      newReactions.push({ userId: currentUserId, emoji });
    }

    // Apply optimistic update
    set(state => ({
      messages: state.messages.map(m =>
        m._id === messageId ? { ...m, reactions: newReactions } : m
      ),
    }));

    try {
      await axiosInstance.post(`/messages/${messageId}/reactions`, { emoji });
    } catch (error) {
      // Rollback on failure
      set(state => ({
        messages: state.messages.map(m =>
          m._id === messageId ? { ...m, reactions: oldReactions } : m
        ),
      }));
      toast.error(error.response?.data?.message || 'Failed to react');
      throw error;
    }
  },

  deleteMessage: async (messageId) => {
    // Optimistic: remove immediately
    const { messages } = get();
    const original = messages.find(m => m._id === messageId);

    set(state => ({
      messages: state.messages.filter(m => m._id !== messageId),
    }));

    try {
      await axiosInstance.delete(`/messages/${messageId}`);
    } catch (error) {
      // Rollback: re-insert message
      if (original) {
        set(state => ({
          messages: [...state.messages, original].sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
          ),
        }));
      }
      toast.error(error.response?.data?.message || 'Failed to delete message');
      throw error;
    }
  },

  deleteMessageForEveryone: async (messageId) => {
    // Optimistic: show as deleted immediately
    const { messages } = get();
    const original = messages.find(m => m._id === messageId);

    set(state => ({
      messages: state.messages.map(m =>
        m._id === messageId
          ? { ...m, deletedForEveryone: true, content: '', mediaUrl: '', type: 'text', reactions: [], editedAt: null }
          : m
      ),
    }));

    try {
      await axiosInstance.delete(`/messages/${messageId}/everyone`);
    } catch (error) {
      // Rollback
      if (original) {
        set(state => ({
          messages: state.messages.map(m =>
            m._id === messageId ? original : m
          ),
        }));
      }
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

      // Add to dedup set so socket handler skips it
      set(state => {
        const newIds = state._addToProcessed(state._processedMessageIds, res.data._id);
        if (state.messages.some(m => m._id === res.data._id)) {
          return {
            isSendingMessage: false,
            _processedMessageIds: newIds,
          };
        }
        return {
          messages: [...state.messages, res.data],
          isSendingMessage: false,
          _processedMessageIds: newIds,
        };
      });
      return res.data;
    } catch (error) {
      const code = error.response?.data?.code;
      if (code === 'CHAT_DISABLED') {
        set({ isSendingMessage: false, chatDisabled: true });
      } else {
        set({ isSendingMessage: false });
      }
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
      // Read receipts are best-effort.
    }
  },

  _handlers: {},

  _getOrCreateHandlers: (conversationId) => {
    const key = conversationId;
    if (get()._handlers[key]) return get()._handlers[key];

    const handlers = {
      onNewMessage: (message) => {
        // Deduplication: skip if we already added this via HTTP response
        const processedIds = get()._processedMessageIds;
        if (processedIds.has(message._id)) return;

        if (message.conversationId === conversationId) {
          set(state => {
            if (state.messages.some(m => m._id === message._id)) return state;
            const newIds = state._addToProcessed(state._processedMessageIds, message._id);
            return {
              messages: [...state.messages, message],
              _processedMessageIds: newIds,
            };
          });
        }
        set(state => {
          const updated = state.conversations.map(c =>
            c._id === message.conversationId
              ? { ...c, lastMessage: message, lastMessageAt: message.createdAt, unreadCount: c._id === conversationId ? 0 : (c.unreadCount || 0) + 1 }
              : c
          );
          // Sort conversations
          const sorted = [...updated].sort((a, b) => {
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;
            const aTime = a.lastMessageAt ? new Date(a.lastMessageAt) : new Date(a.createdAt);
            const bTime = b.lastMessageAt ? new Date(b.lastMessageAt) : new Date(b.createdAt);
            return bTime - aTime;
          });
          return { conversations: sorted };
        });
      },

      onMessageEdited: (data) => {
        if (data.conversationId === conversationId) {
          set(state => ({
            messages: state.messages.map(m =>
              m._id === data.messageId
                ? { ...m, content: data.content, editedAt: data.editedAt }
                : m
            ),
          }));
        }
      },

      onMessageRead: (data) => {
        if (data.conversationId === conversationId) {
          const currentUserId = useAuthStore.getState().authUser?._id;
          set(state => ({
            messages: state.messages.map(m => {
              const senderId = m.senderId?._id || m.senderId;
              if (senderId !== currentUserId) return m;
              return { ...m, readBy: [...(m.readBy || []), { userId: data.readBy, readAt: data.readAt }] };
            }),
          }));
        }
      },

      onMessageDelivered: (data) => {
        if (data.conversationId === conversationId) {
          const currentUserId = useAuthStore.getState().authUser?._id;
          set(state => ({
            messages: state.messages.map(m => {
              const senderId = m.senderId?._id || m.senderId;
              if (senderId !== currentUserId) return m;
              if ((m.deliveredTo || []).some(d => d.userId === data.userId)) return m;
              return { ...m, deliveredTo: [...(m.deliveredTo || []), { userId: data.userId, deliveredAt: new Date() }] };
            }),
          }));
        }
      },

      // Fixed: only update reactions array, not replace entire message
      onMessageReacted: (data) => {
        set(state => ({
          messages: state.messages.map(m =>
            m._id === data.messageId
              ? { ...m, reactions: data.reactions || [] }
              : m
          ),
        }));
      },

      // Fixed: delete-for-me only affects the deleting user
      onMessageDeleted: (data) => {
        const currentUserId = useAuthStore.getState().authUser?._id;
        if (data.userId !== currentUserId) return; // Ignore other users' deletions
        set(state => ({
          messages: state.messages.filter(m => m._id !== data.messageId),
        }));
      },

      // Fixed: properly mark as deleted with content clearing
      onMessageDeletedEveryone: (data) => {
        set(state => ({
          messages: state.messages.map(m =>
            m._id === data.messageId
              ? { ...m, deletedForEveryone: true, content: '', mediaUrl: '', type: 'text', reactions: [], editedAt: null }
              : m
          ),
        }));
      },

      onTypingStart: (data) => {
        if (data.conversationId === conversationId) {
          set(state => ({ typingUsers: { ...state.typingUsers, [data.userId]: data.username } }));
        }
      },
      onTypingStop: (data) => {
        if (data.conversationId === conversationId) {
          set(state => {
            const newTyping = { ...state.typingUsers };
            delete newTyping[data.userId];
            return { typingUsers: newTyping };
          });
        }
      },
      onConversationUpdated: (data) => {
        if (data.conversationId === conversationId) {
          set(state => ({
            conversations: state.conversations.map(c =>
              c._id === conversationId
                ? { ...c, disappearingDuration: data.disappearingDuration, lastMessage: data.lastMessage, lastMessageAt: data.lastMessageAt }
                : c
            )
          }));
        }
      },
    };

    set(state => ({ _handlers: { ...state._handlers, [key]: handlers } }));
    return handlers;
  },

  _isSocketInitialized: false,

  initializeSocketListeners: () => {
    if (get()._isSocketInitialized) return;
    const socket = connectSocket();
    if (!socket) return;

    // Handle connection / reconnection
    const handleConnect = () => {
      get().joinConversationRooms();
    };
    socket.on('connect', handleConnect);
    if (socket.connected) {
      handleConnect();
    }

    // Register all message/conversation listeners globally
    socket.on('message:new', (message) => {
      const processedIds = get()._processedMessageIds;
      if (processedIds.has(message._id)) return;
      const activeId = get().selectedConversation?._id;
      if (message.conversationId === activeId) {
        set(state => {
          if (state.messages.some(m => m._id === message._id)) return state;
          const newIds = state._addToProcessed(state._processedMessageIds, message._id);
          return {
            messages: [...state.messages, message],
            _processedMessageIds: newIds,
          };
        });
      }
      set(state => {
        const updated = state.conversations.map(c =>
          c._id === message.conversationId
            ? { ...c, lastMessage: message, lastMessageAt: message.createdAt, unreadCount: c._id === activeId ? 0 : (c.unreadCount || 0) + 1 }
            : c
        );
        const sorted = [...updated].sort((a, b) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          const aTime = a.lastMessageAt ? new Date(a.lastMessageAt) : new Date(a.createdAt);
          const bTime = b.lastMessageAt ? new Date(b.lastMessageAt) : new Date(b.createdAt);
          return bTime - aTime;
        });
        return { conversations: sorted };
      });
    });

    socket.on('message:edited', (data) => {
      const activeId = get().selectedConversation?._id;
      if (data.conversationId === activeId) {
        set(state => ({
          messages: state.messages.map(m =>
            m._id === data.messageId ? { ...m, content: data.content, editedAt: data.editedAt } : m
          ),
        }));
      }
    });

    socket.on('message:read', (data) => {
      const activeId = get().selectedConversation?._id;
      if (data.conversationId === activeId) {
        const currentUserId = useAuthStore.getState().authUser?._id;
        set(state => ({
          messages: state.messages.map(m => {
            const senderId = m.senderId?._id || m.senderId;
            if (senderId !== currentUserId) return m;
            return { ...m, readBy: [...(m.readBy || []), { userId: data.readBy, readAt: data.readAt }] };
          }),
        }));
      }
    });

    socket.on('message:delivered', (data) => {
      const activeId = get().selectedConversation?._id;
      if (data.conversationId === activeId) {
        const currentUserId = useAuthStore.getState().authUser?._id;
        set(state => ({
          messages: state.messages.map(m => {
            const senderId = m.senderId?._id || m.senderId;
            if (senderId !== currentUserId) return m;
            if ((m.deliveredTo || []).some(d => d.userId === data.userId)) return m;
            return { ...m, deliveredTo: [...(m.deliveredTo || []), { userId: data.userId, deliveredAt: new Date() }] };
          }),
        }));
      }
    });

    socket.on('message:reacted', (data) => {
      set(state => ({
        messages: state.messages.map(m =>
          m._id === data.messageId ? { ...m, reactions: data.reactions || [] } : m
        ),
      }));
    });

    socket.on('message:deleted', (data) => {
      const currentUserId = useAuthStore.getState().authUser?._id;
      if (data.userId !== currentUserId) return;
      set(state => ({
        messages: state.messages.filter(m => m._id !== data.messageId),
      }));
    });

    socket.on('message:deleted-everyone', (data) => {
      set(state => ({
        messages: state.messages.map(m =>
          m._id === data.messageId
            ? { ...m, deletedForEveryone: true, content: '', mediaUrl: '', type: 'text', reactions: [], editedAt: null }
            : m
        ),
      }));
    });

    socket.on('typing:start', (data) => {
      const activeId = get().selectedConversation?._id;
      if (data.conversationId === activeId) {
        set(state => ({ typingUsers: { ...state.typingUsers, [data.userId]: data.username } }));
      }
    });

    socket.on('typing:stop', (data) => {
      const activeId = get().selectedConversation?._id;
      if (data.conversationId === activeId) {
        set(state => {
          const newTyping = { ...state.typingUsers };
          delete newTyping[data.userId];
          return { typingUsers: newTyping };
        });
      }
    });

    socket.on('conversation:updated', (data) => {
      set(state => ({
        conversations: state.conversations.map(c =>
          c._id === data.conversationId
            ? { ...c, disappearingDuration: data.disappearingDuration, lastMessage: data.lastMessage, lastMessageAt: data.lastMessageAt }
            : c
        )
      }));
    });

    socket.on('conversation:deleted', (data) => {
      const activeId = get().selectedConversation?._id;
      if (data.conversationId === activeId) {
        set({ selectedConversation: null, messages: [] });
      }
      set(state => ({
        conversations: state.conversations.filter(c => c._id !== data.conversationId)
      }));
    });

    socket.on('user:blocked', (data) => {
      set(state => {
        const activeId = state.selectedConversation?._id;
        const targetConv = state.conversations.find(c => c.otherUser?._id === data.byUserId);
        const nextState = {};
        if (targetConv) {
          if (activeId === targetConv._id) {
            nextState.selectedConversation = null;
            nextState.messages = [];
          }
          nextState.conversations = state.conversations.filter(c => c._id !== targetConv._id);
        }
        return nextState;
      });
    });

    set({ _isSocketInitialized: true });
  },

  subscribeToMessages: (conversationId) => {},
  unsubscribeFromMessages: (conversationId) => {},
  subscribeToTyping: (conversationId) => {},
  unsubscribeFromTyping: (conversationId) => {},

  emitTypingStart: (conversationId) => {
    const socket = connectSocket();
    if (!socket) return;
    socket.emit('typing:start', { conversationId });
  },

  emitTypingStop: (conversationId) => {
    const socket = connectSocket();
    if (!socket) return;
    socket.emit('typing:stop', { conversationId });
  },

  joinConversationRooms: () => {
    const socket = connectSocket();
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
      editingMessage: null,
      _processedMessageIds: new Set(),
      chatDisabled: false,
    });
  },
}));
