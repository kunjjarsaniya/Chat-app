import React, { useEffect, useRef, useCallback, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';
import { getSocket } from '../lib/socket';
import { ArrowLeft, User, Loader2, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import MessageBubble from '../components/chat/MessageBubble';
import ChatInput from '../components/chat/ChatInput';
import TypingIndicator from '../components/chat/TypingIndicator';
import toast from 'react-hot-toast';

const ChatThread = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { authUser } = useAuthStore();
  const {
    messages, isMessagesLoading, hasMoreMessages, nextCursor,
    isSendingMessage, typingUsers, selectedConversation,
    getMessages, sendMessage, sendMediaMessage, reactToMessage,
    deleteMessage, deleteMessageForEveryone, forwardMessage, markAsRead,
    subscribeToMessages, unsubscribeFromMessages,
    subscribeToTyping, unsubscribeFromTyping,
    emitTypingStart, emitTypingStop,
    resetChat, getConversations
  } = useChatStore();

  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const typingTimerRef = useRef(null);
  const prevMessagesLengthRef = useRef(0);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [replyToMessage, setReplyToMessage] = useState(null);

  useEffect(() => {
    resetChat();
    getConversations();
    getMessages(conversationId);

    const socket = getSocket();
    if (socket) {
      socket.emit('join-conversations', [conversationId]);
    }

    subscribeToMessages(conversationId);
    subscribeToTyping(conversationId);
    markAsRead(conversationId);

    return () => {
      unsubscribeFromMessages(conversationId);
      unsubscribeFromTyping(conversationId);
      resetChat();
    };
  }, [conversationId]);

  useEffect(() => {
    if (messages.length > prevMessagesLengthRef.current) {
      const container = messagesContainerRef.current;
      const isNearBottom = container
        ? container.scrollHeight - container.scrollTop - container.clientHeight < 150
        : true;
      if (isNearBottom) {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
    }
    prevMessagesLengthRef.current = messages.length;
  }, [messages.length]);

  useEffect(() => {
    markAsRead(conversationId);
  }, [messages.length]);

  const otherUser = selectedConversation?.otherUser;

  const handleScroll = useCallback(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;
    setShowScrollBtn(!isNearBottom);

    if (container.scrollTop < 50 && hasMoreMessages && !isMessagesLoading && nextCursor) {
      const prevHeight = container.scrollHeight;
      getMessages(conversationId, nextCursor).then(() => {
        requestAnimationFrame(() => {
          if (container) {
            container.scrollTop = container.scrollHeight - prevHeight;
          }
        });
      });
    }
  }, [hasMoreMessages, isMessagesLoading, nextCursor, conversationId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollBtn(false);
  };

  const handleSend = async (content, replyToId = null) => {
    await sendMessage(conversationId, content, replyToId);
    setReplyToMessage(null);
    setTimeout(() => scrollToBottom(), 100);
  };

  const handleSendMedia = async (file, caption, replyToId = null) => {
    await sendMediaMessage(conversationId, file, caption, replyToId);
    setReplyToMessage(null);
    setTimeout(() => scrollToBottom(), 100);
  };

  const handleReply = (message) => {
    setReplyToMessage(message);
  };

  const handleReact = async (messageId, emoji) => {
    await reactToMessage(messageId, emoji);
  };

  const handleDelete = async (messageId) => {
    await deleteMessage(messageId);
  };

  const handleDeleteEveryone = async (messageId) => {
    await deleteMessageForEveryone(messageId);
  };

  const handleForward = async (message) => {
    try {
      await forwardMessage(message._id, conversationId);
      toast.success('Message forwarded');
    } catch {
    }
  };

  const handleTypingStart = () => {
    emitTypingStart(conversationId);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      emitTypingStop(conversationId);
    }, 2000);
  };

  const handleTypingStop = () => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    emitTypingStop(conversationId);
  };

  const formatDateGroup = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now - d;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const shouldShowDate = (index) => {
    if (index === 0) return true;
    const curr = new Date(messages[index].createdAt);
    const prev = new Date(messages[index - 1].createdAt);
    return curr.toDateString() !== prev.toDateString();
  };

  const shouldShowTimestamp = (index) => {
    if (index === messages.length - 1) return true;
    const curr = messages[index];
    const next = messages[index + 1];
    const diff = new Date(next.createdAt) - new Date(curr.createdAt);
    if (diff > 300000) return true;
    if (curr.senderId?.toString() !== next.senderId?.toString()) return true;
    return false;
  };

  const typingUsernames = Object.values(typingUsers);
  const isTyping = typingUsernames.length > 0;

  return (
    <div className="h-full flex flex-col bg-[#0b141a]">
      <header className="h-14 bg-[#1f2c33] flex items-center gap-2 px-3 z-10 shrink-0">
        <button onClick={() => navigate('/')} className="p-1.5 text-[#8696a0] hover:text-[#e9edef] rounded-full transition-colors shrink-0">
          <ArrowLeft size={20} />
        </button>
        <div className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer" onClick={() => otherUser && navigate(`/user/${otherUser.username}`)}>
          <div className="relative w-9 h-9 rounded-full overflow-hidden shrink-0 bg-[#2a3942]">
            {otherUser?.avatarUrl ? (
              <img src={otherUser.avatarUrl} alt={otherUser.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <User size={18} className="text-[#8696a0]" />
              </div>
            )}
            {otherUser?.isOnline && (
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-[#1f2c33] rounded-full" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#e9edef] truncate">{otherUser?.name || 'Conversation'}</p>
            {isTyping ? (
              <p className="text-xs text-[#00a884]">typing...</p>
            ) : otherUser?.isOnline ? (
              <p className="text-xs text-[#8696a0]">online</p>
            ) : null}
          </div>
        </div>
      </header>

      <main
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto relative"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%231f2c33' fill-opacity='0.15'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundColor: '#0b141a'
        }}
      >
        <div className="px-2 py-3 max-w-3xl mx-auto">
          {isMessagesLoading && messages.length === 0 ? (
            <div className="flex items-center justify-center h-full py-20">
              <Loader2 className="w-6 h-6 animate-spin text-[#00a884]" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex items-center justify-center h-full py-20 text-[#8696a0] text-sm">
              <div className="text-center">
                <p className="text-lg mb-1">No messages yet</p>
                <p className="text-xs">Say hello to start chatting!</p>
              </div>
            </div>
          ) : (
            <>
              {isMessagesLoading && (
                <div className="flex justify-center py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#8696a0]" />
                </div>
              )}
              {messages.map((msg, index) => (
                <React.Fragment key={msg._id || index}>
                  {shouldShowDate(index) && (
                    <div className="flex justify-center py-2 sticky top-0 z-10">
                      <span className="text-[11px] text-[#8696a0] bg-[#182229] shadow-sm px-3 py-1 rounded-md">
                        {formatDateGroup(msg.createdAt)}
                      </span>
                    </div>
                  )}
                  <MessageBubble
                    message={msg}
                    isOwn={msg.senderId?._id === authUser?._id || msg.senderId === authUser?._id}
                    showTimestamp={shouldShowTimestamp(index)}
                    onReply={handleReply}
                    onReact={handleReact}
                    onDelete={handleDelete}
                    onDeleteEveryone={handleDeleteEveryone}
                    onForward={handleForward}
                  />
                </React.Fragment>
              ))}
              {isTyping && (
                <div className="flex justify-start px-2 mt-1">
                  <div className="bg-[#202c33] rounded-[8px] rounded-bl-[4px] px-3 py-2.5">
                    <TypingIndicator />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        <AnimatePresence>
          {showScrollBtn && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={scrollToBottom}
              className="absolute bottom-4 right-4 w-9 h-9 bg-[#1f2c33] text-[#8696a0] hover:text-[#e9edef] rounded-full flex items-center justify-center shadow-lg hover:bg-[#2a3942] transition-colors z-10"
            >
              <ChevronDown size={20} />
            </motion.button>
          )}
        </AnimatePresence>
      </main>

      <div className="shrink-0">
        <ChatInput
          onSend={handleSend}
          onSendMedia={handleSendMedia}
          disabled={isSendingMessage}
          onTypingStart={handleTypingStart}
          onTypingStop={handleTypingStop}
          replyTo={replyToMessage}
          onCancelReply={() => setReplyToMessage(null)}
        />
      </div>
    </div>
  );
};

export default ChatThread;
