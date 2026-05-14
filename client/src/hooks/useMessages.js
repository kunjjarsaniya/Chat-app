// hooks/useMessages.js — Message fetch, send + realtime subscription
import { useEffect, useCallback } from 'react';
import { useChatStore } from '../store/useChatStore';
import { useAuthStore } from '../store/useAuthStore';

/**
 * Encapsulates message lifecycle for a given conversation.
 *
 * Usage:
 *   const { messages, sendMessage, isLoading } = useMessages();
 */
export function useMessages() {
  const {
    messages,
    selectedUser,
    getMessages,
    sendMessage,
    subscribeToMessages,
    unsubscribeFromMessages,
  } = useChatStore();
  const { socket } = useAuthStore();

  // Fetch when selected user changes
  useEffect(() => {
    if (selectedUser?._id) {
      getMessages(selectedUser._id);
    }
  }, [selectedUser?._id, getMessages]);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!socket) return;
    const unsub = subscribeToMessages();
    return () => {
      if (typeof unsub === 'function') unsub();
      else unsubscribeFromMessages();
    };
  }, [socket, subscribeToMessages, unsubscribeFromMessages]);

  const handleSend = useCallback(
    async (payload) => {
      if (!selectedUser?._id) return null;
      return sendMessage(payload);
    },
    [selectedUser?._id, sendMessage],
  );

  return {
    messages,
    sendMessage: handleSend,
  };
}
