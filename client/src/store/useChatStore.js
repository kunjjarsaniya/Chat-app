import { create } from 'zustand';
import api from '../lib/api.js';
import toast from 'react-hot-toast';
import { getApiErrorMessage } from '../lib/utils.js';
import { useAuthStore } from './useAuthStore.js';

export const useChatStore = create((set, get) => ({
  messages: [],
  users: [],
  selectedUser: null,
  unseenMessages: {},
  groups: [],
  selectedGroup: null,
  groupMessages: [],

  // For the new frontend_plan structure (optional, but keep them if components use them or will use them)
  conversations: [],
  selectedConversationId: null,
  typingUsers: {},

  setMessages: (messages) => set({ messages }),
  setUsers: (users) => set({ users }),
  setSelectedUser: (user) => set({ selectedUser: user }),
  setUnseenMessages: (unseenMessages) => set({ unseenMessages }),
  setGroups: (groups) => set({ groups }),
  setSelectedGroup: (group) => set({ selectedGroup: group }),
  setGroupMessages: (groupMessages) => set({ groupMessages }),

  // get all users for sidebar
  getAllUsers: async () => {
    try {
      const { data } = await api.get("/messages/users");
      if (data.success) {
        set({ users: data.users, unseenMessages: data.unseenMessages });
      }
    } catch (error) {
      toast.error(error.message);
    }
  },

  // get messages for selected user
  getMessages: async (userId) => {
    if (!userId) {
      set({ messages: [] });
      return;
    }
    try {
      const { data } = await api.get(`/messages/${userId}`);
      if (data?.success) {
        set({ messages: data.messages || [] });
      } else {
        toast.error(data?.message || 'Failed to load messages');
        set({ messages: [] });
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast.error(error.response?.data?.message || error.message || 'Error loading messages');
      set({ messages: [] });
    }
  },

  // send message to selected user
  sendMessage: async (messageData) => {
    const { selectedUser } = get();
    if (!selectedUser?._id) {
      console.error('No selected user when trying to send message');
      toast.error('No recipient selected');
      return;
    }

    try {
      const response = await api.post(`/messages/send/${selectedUser._id}`, messageData);
      if (response.data?.success) {
        return response.data.newMessage;
      } else {
        throw new Error(response.data?.message || 'Failed to send message');
      }
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Error sending message');
      toast.error(errorMessage);
      throw error;
    }
  },

  // --- Group functions ---

  getMyGroups: async () => {
    try {
      const { data } = await api.get("/groups/my-groups");
      if (data.success) {
        set({ groups: data.groups });
      }
    } catch (error) {
      console.error("Error fetching groups:", error);
    }
  },

  getGroupMessages: async (groupId) => {
    if (!groupId) {
      set({ groupMessages: [] });
      return;
    }
    try {
      const { data } = await api.get(`/groups/${groupId}/messages`);
      if (data.success) {
        set({ groupMessages: data.messages || [] });
      }
    } catch (error) {
      console.error("Error fetching group messages:", error);
      set({ groupMessages: [] });
    }
  },

  sendGroupMessage: async (messageData) => {
    const { selectedGroup } = get();
    if (!selectedGroup?._id) {
      toast.error('No group selected');
      return;
    }
    try {
      const response = await api.post(`/groups/${selectedGroup._id}/send`, messageData);
      if (response.data?.success) {
        return response.data.newMessage;
      } else {
        throw new Error(response.data?.message || 'Failed to send message');
      }
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Error sending group message');
      toast.error(errorMessage);
      throw error;
    }
  },

  createGroup: async (name, memberIds) => {
    try {
      const { data } = await api.post("/groups/create", { name, members: memberIds });
      if (data.success) {
        set((state) => ({ groups: [data.group, ...state.groups] }));
        toast.success('Group created');
        return data.group;
      }
    } catch (error) {
      toast.error('Failed to create group');
      throw error;
    }
  },

  handleSelectGroup: (group) => {
    set({ selectedGroup: group, selectedUser: null });
    get().getGroupMessages(group._id);
  },

  handleSelectUser: (user) => {
    set({ selectedUser: user, selectedGroup: null });
    get().getMessages(user._id);
  },

  leaveGroup: async (groupId) => {
    try {
      const { data } = await api.post("/groups/leave", { groupId });
      if (data.success) {
        set((state) => {
          const newGroups = state.groups.filter((g) => g._id !== groupId);
          const isCurrentGroup = state.selectedGroup?._id === groupId;
          return {
            groups: newGroups,
            selectedGroup: isCurrentGroup ? null : state.selectedGroup,
            groupMessages: isCurrentGroup ? [] : state.groupMessages
          };
        });
        toast.success('Left the group');
      }
    } catch (error) {
      console.error('Failed to leave group:', error);
      toast.error('Failed to leave group');
    }
  },

  updateGroup: async (groupId, updates) => {
    try {
      const { data } = await api.put(`/groups/${groupId}/update`, updates);
      if (data.success) {
        set((state) => {
          const newGroups = state.groups.map((g) => g._id === groupId ? data.group : g);
          const isCurrentGroup = state.selectedGroup?._id === groupId;
          return {
            groups: newGroups,
            selectedGroup: isCurrentGroup ? data.group : state.selectedGroup
          };
        });
        toast.success('Group updated');
        return data.group;
      }
    } catch (error) {
      toast.error('Failed to update group');
      throw error;
    }
  },

  toggleReaction: async (messageId, emoji) => {
    try {
      const { data } = await api.post(`/messages/react/${messageId}`, { emoji });
      if (data.success) {
        set((state) => {
          const updateReactions = (prev) => prev.map((m) => m._id === messageId ? { ...m, reactions: data.reactions } : m);
          return {
            messages: updateReactions(state.messages),
            groupMessages: updateReactions(state.groupMessages)
          };
        });
        return data.reactions;
      }
    } catch (error) {
      console.error("Error toggling reaction:", error);
    }
  },

  forwardMessage: async (messageId, targetUserId) => {
    try {
      const { data } = await api.post('/messages/forward', { messageId, targetUserId });
      if (data.success) {
        toast.success('Message forwarded');
        return data.newMessage;
      }
    } catch (error) {
      toast.error('Failed to forward message');
      throw error;
    }
  },

  blockUser: async (targetUserId) => {
    try {
      const { data } = await api.post('/auth/block', { targetUserId });
      if (data.success) {
        toast.success('User blocked');
        return true;
      }
    } catch (error) {
      console.error('Failed to block user:', error);
      toast.error('Failed to block user');
      return false;
    }
  },

  unblockUser: async (targetUserId) => {
    try {
      const { data } = await api.post('/auth/unblock', { targetUserId });
      if (data.success) {
        toast.success('User unblocked');
        return true;
      }
    } catch (error) {
      console.error('Failed to unblock user:', error);
      toast.error('Failed to unblock user');
      return false;
    }
  },

  transferGroupAdmin: async (groupId, newAdminId) => {
    try {
      const { data } = await api.post('/groups/transfer-admin', { groupId, newAdminId });
      if (data.success) {
        set((state) => {
          const newGroups = state.groups.map((g) => g._id === groupId ? data.group : g);
          const isCurrentGroup = state.selectedGroup?._id === groupId;
          return {
            groups: newGroups,
            selectedGroup: isCurrentGroup ? data.group : state.selectedGroup
          };
        });
        toast.success('Admin transferred');
        return data.group;
      }
    } catch (error) {
      toast.error('Failed to transfer admin');
      throw error;
    }
  },

  subscribeToMessages: () => {
    const { socket, authUser } = useAuthStore.getState();
    if (!socket || !authUser) return () => {};

    const handleNewMessage = (newMessage) => {
      const state = get();
      const currentUserId = authUser._id.toString();
      const messageSenderId = newMessage.senderId?._id?.toString() || newMessage.senderId?.toString();
      const messageReceiverId = newMessage.receiverId?._id?.toString() || newMessage.receiverId?.toString();
      const selectedUserId = state.selectedUser?._id?.toString();

      const isMessageForCurrentChat =
        (messageSenderId === selectedUserId) ||
        (messageReceiverId === selectedUserId) ||
        (messageSenderId === currentUserId && messageReceiverId === selectedUserId) ||
        (messageReceiverId === currentUserId && messageSenderId === selectedUserId);

      if (isMessageForCurrentChat) {
        set((s) => {
          if (!s.messages.some(msg => msg._id === newMessage._id)) {
            return { messages: [...s.messages, newMessage] };
          }
          return s;
        });

        if (messageReceiverId === currentUserId) {
          api.put(`/messages/mark-seen/${newMessage._id}`).catch(console.error);
        }
      }

      if (messageSenderId !== currentUserId) {
        set((s) => ({
          unseenMessages: {
            ...s.unseenMessages,
            [messageSenderId]: (s.unseenMessages[messageSenderId] || 0) + 1
          }
        }));
      }
    };

    socket.off("newMessage");
    socket.off("newGroupMessage");
    socket.on("newMessage", handleNewMessage);

    const handleNewGroupMessage = ({ groupId, message }) => {
      const state = get();
      if (state.selectedGroup?._id === groupId) {
        set((s) => {
          if (!s.groupMessages.some((m) => m._id === message._id)) {
            return { groupMessages: [...s.groupMessages, message] };
          }
          return s;
        });
      }
    };
    socket.on("newGroupMessage", handleNewGroupMessage);

    const handleMessageReaction = ({ messageId, reactions }) => {
      set((s) => {
        const updateFn = (prev) => prev.map((m) => m._id === messageId ? { ...m, reactions } : m);
        return {
          messages: updateFn(s.messages),
          groupMessages: updateFn(s.groupMessages)
        };
      });
    };
    socket.on("messageReaction", handleMessageReaction);

    const handleReadReceipt = ({ messageId }) => {
      set((s) => ({
        messages: s.messages.map((m) => m._id === messageId ? { ...m, seen: true } : m)
      }));
    };
    socket.on("messageReadReceipt", handleReadReceipt);

    return () => {
      if (socket) {
        socket.off("newMessage", handleNewMessage);
        socket.off("newGroupMessage", handleNewGroupMessage);
        socket.off("messageReaction", handleMessageReaction);
        socket.off("messageReadReceipt", handleReadReceipt);
      }
    };
  },

  unsubscribeFromMessages: () => {
    const { socket } = useAuthStore.getState();
    if (socket) {
      socket.off("newMessage");
      socket.off("newGroupMessage");
      socket.off("messageReaction");
    }
  },
  
  // From plan
  setConversations: (convos) => set({ conversations: convos }),
  selectConversation: (id) => set({ selectedConversationId: id }),
  setTyping: (conversationId, userId, isTyping) =>
    set((s) => {
      const prev = s.typingUsers[conversationId] || [];
      const next = isTyping ? [...new Set([...prev, userId])] : prev.filter(id => id !== userId);
      return { typingUsers: { ...s.typingUsers, [conversationId]: next } };
    }),

}));
