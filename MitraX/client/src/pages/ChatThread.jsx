import React, { useEffect, useRef, useCallback, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';
import { connectSocket, getSocket } from '../lib/socket';
import { ArrowLeft, User, Loader2, Trash2, Forward, X, ChevronDown, Search, MoreVertical, Volume2, VolumeX, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import MessageBubble from '../components/chat/MessageBubble';
import ChatInfoPanel from '../components/chat/ChatInfoPanel';
import MessageSearchPanel from '../components/chat/MessageSearchPanel';
import ChatInput from '../components/chat/ChatInput';
import TypingIndicator from '../components/chat/TypingIndicator';
import ForwardDialog from '../components/chat/ForwardDialog';
import ConversationsSidebar from '../components/chat/ConversationsSidebar';
import toast from 'react-hot-toast';

const ChatThread = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { authUser } = useAuthStore();
  const {
    conversations, messages, isMessagesLoading, hasMoreMessages, nextCursor,
    isSendingMessage, typingUsers, selectedConversation, editingMessage,
    getMessages, sendMessage, sendMediaMessage, reactToMessage,
    deleteMessage, deleteMessageForEveryone, markAsRead,
    subscribeToMessages, unsubscribeFromMessages,
    subscribeToTyping, unsubscribeFromTyping,
    emitTypingStart, emitTypingStop,
    resetChat, getConversations, chatDisabled,
    setEditingMessage, cancelEditing, canEditMessage, editMessage
  } = useChatStore();

  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const typingTimerRef = useRef(null);
  const prevMessagesLengthRef = useRef(0);
  const isFirstLoadRef = useRef(true);
  const [replyToMessage, setReplyToMessage] = useState(null);
  const [forwardingMessages, setForwardingMessages] = useState([]); // Array for multi-select
  const [selectedMessages, setSelectedMessages] = useState([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [unreadCountSinceScrollUp, setUnreadCountSinceScrollUp] = useState(0);
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [showSearchPanel, setShowSearchPanel] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const headerMenuRef = useRef(null);

  useEffect(() => {
    if (!showHeaderMenu) return;
    const clickOutside = (e) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(e.target)) {
        setShowHeaderMenu(false);
      }
    };
    document.addEventListener('mousedown', clickOutside);
    return () => document.removeEventListener('mousedown', clickOutside);
  }, [showHeaderMenu]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  useEffect(() => {
    resetChat();
    getConversations();
    getMessages(conversationId);
    isFirstLoadRef.current = true;
    setUnreadCountSinceScrollUp(0);
    setShowInfoPanel(false);
    setShowSearchPanel(false);
    setSearchQuery('');

    const socket = connectSocket();
    if (socket) {
      socket.emit('join-conversations', [conversationId]);
      
      const handleConnect = () => {
        socket.emit('join-conversations', [conversationId]);
      };
      
      socket.on('connect', handleConnect);

      subscribeToMessages(conversationId);
      subscribeToTyping(conversationId);
      markAsRead(conversationId);

      return () => {
        socket.off('connect', handleConnect);
        unsubscribeFromMessages(conversationId);
        unsubscribeFromTyping(conversationId);
        resetChat();
      };
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  useEffect(() => {
    if (messages.length > 0) {
      if (isFirstLoadRef.current) {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
        isFirstLoadRef.current = false;
      } else if (messages.length > prevMessagesLengthRef.current) {
        const container = messagesContainerRef.current;
        const isNearBottom = container
          ? container.scrollHeight - container.scrollTop - container.clientHeight < 180
          : true;
        if (isNearBottom) {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
          setUnreadCountSinceScrollUp(0);
        } else {
          const lastMsg = messages[messages.length - 1];
          const isOwn = lastMsg.senderId?._id === authUser?._id || lastMsg.senderId === authUser?._id;
          if (!isOwn) {
            setUnreadCountSinceScrollUp(prev => prev + 1);
          }
        }
      }
    }
    prevMessagesLengthRef.current = messages.length;
  }, [messages.length, authUser?._id]);

  const currentConversation = selectedConversation || conversations.find(
    (conversation) => conversation._id === conversationId
  );
  const otherUser = currentConversation?.otherUser;

  const handleScroll = useCallback(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const isScrolledUp = container.scrollHeight - container.scrollTop - container.clientHeight > 300;
    setShowScrollBottom(isScrolledUp);
    if (!isScrolledUp) {
      setUnreadCountSinceScrollUp(0);
    }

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

  const handleSend = async (content, replyToId = null) => {
    await sendMessage(conversationId, content, replyToId);
    setReplyToMessage(null);
    isFirstLoadRef.current = false;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setUnreadCountSinceScrollUp(0);
  };

  const handleSendMedia = async (file, caption, replyToId = null) => {
    await sendMediaMessage(conversationId, file, caption, replyToId);
    setReplyToMessage(null);
    isFirstLoadRef.current = false;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setUnreadCountSinceScrollUp(0);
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

  const handleForward = (message) => {
    setForwardingMessages([message]);
  };

  const handleBulkForward = () => {
    const msgs = messages.filter(m => selectedMessages.includes(m._id));
    setForwardingMessages(msgs);
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Delete ${selectedMessages.length} messages for you?`)) {
      for (const id of selectedMessages) {
        await deleteMessage(id);
      }
      setIsSelectionMode(false);
      setSelectedMessages([]);
    }
  };

  const toggleMessageSelection = (messageId) => {
    setSelectedMessages(prev => 
      prev.includes(messageId) 
        ? prev.filter(id => id !== messageId) 
        : [...prev, messageId]
    );
  };

  const handleSelectAll = () => {
    if (selectedMessages.length === messages.length) {
      setSelectedMessages([]);
    } else {
      setSelectedMessages(messages.map(m => m._id));
    }
  };

  const enterSelectionMode = (messageId) => {
    setIsSelectionMode(true);
    setSelectedMessages([messageId]);
  };

  const exitSelectionMode = () => {
    setIsSelectionMode(false);
    setSelectedMessages([]);
  };

  const handleEdit = (message) => {
    if (canEditMessage(message)) {
      setEditingMessage(message);
    } else {
      toast.error('This message can no longer be edited');
    }
  };

  const handleEditSave = async (content) => {
    if (!editingMessage) return;
    try {
      await editMessage(editingMessage._id, content);
    } catch {
      // Store handles error toast
    }
  };

  const scrollToMessage = useCallback((messageId) => {
    const el = document.getElementById(`msg-${messageId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Remove any existing highlight first
      el.classList.remove('message-flash');
      // Trigger reflow to restart animation
      void el.offsetWidth;
      el.classList.add('message-flash');
      setTimeout(() => el.classList.remove('message-flash'), 2000);
    }
  }, []);

  const handleMediaLoad = useCallback(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 500;
    if (isNearBottom || isFirstLoadRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, []);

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
    const dMid = new Date(d);
    dMid.setHours(0, 0, 0, 0);

    const now = new Date();
    const nowMid = new Date(now);
    nowMid.setHours(0, 0, 0, 0);

    const diffTime = nowMid.getTime() - dMid.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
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
  const headerSubtitle = isTyping
    ? 'typing...'
    : otherUser?.isOnline
      ? 'online'
      : otherUser?.username
        ? `@${otherUser.username}`
        : 'Private chat';

  return (
    <div className="flex h-full w-full overflow-hidden bg-background-primary">
      {/* Chats list sidebar on desktop */}
      <ConversationsSidebar className="hidden md:flex" />

      {/* Main chat viewport */}
      <div className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background-primary">
        <header className="relative z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/75 bg-surface-glass px-4 backdrop-blur-xl">
          <div className="flex w-full items-center gap-3">
            <button onClick={() => navigate('/')} className="md:hidden icon-btn h-10 w-10 shrink-0">
              <ArrowLeft size={20} />
            </button>
            <div className="flex min-w-0 flex-1 items-center gap-3 cursor-pointer" onClick={() => { setShowInfoPanel(prev => !prev); setShowSearchPanel(false); }}>
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-muted shadow-sm">
                {otherUser?.avatarUrl ? (
                  <img src={otherUser.avatarUrl} alt={otherUser.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <User size={18} className="text-text-secondary" />
                  </div>
                )}
                {otherUser?.isOnline && (
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface bg-brand-accent" />
                )}
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-text-primary">
                  {otherUser?.name || otherUser?.username || 'Chat'}
                  {currentConversation?.disappearingDuration > 0 && (
                    <Clock size={12} className="text-amber-500 animate-pulse shrink-0" title="Disappearing messages enabled" />
                  )}
                </p>
                <p className={`truncate text-xs ${isTyping ? 'text-brand' : 'text-text-tertiary'}`}>
                  {headerSubtitle}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setShowSearchPanel(prev => !prev);
                  setShowInfoPanel(false);
                }}
                className={`icon-btn h-9 w-9 shrink-0 cursor-pointer rounded-xl ${showSearchPanel ? 'text-brand bg-brand-soft/20' : ''}`}
                title="Search messages"
              >
                <Search size={18} />
              </button>

              <div className="relative" ref={headerMenuRef}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowHeaderMenu(prev => !prev);
                  }}
                  className={`icon-btn h-9 w-9 shrink-0 cursor-pointer rounded-xl ${showHeaderMenu ? 'text-brand bg-brand-soft/20' : ''}`}
                  title="Chat options"
                >
                  <MoreVertical size={18} />
                </button>
                {showHeaderMenu && (
                  <div className="menu-panel absolute right-0 top-11 z-[35] w-52 animate-in fade-in duration-100">
                    <button
                      onClick={() => {
                        setShowHeaderMenu(false);
                        setShowInfoPanel(prev => !prev);
                        setShowSearchPanel(false);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs hover:bg-surface-muted text-text-primary flex items-center gap-2 cursor-pointer font-medium"
                    >
                      <User size={13} />
                      Contact Info
                    </button>
                    <button
                      onClick={async () => {
                        setShowHeaderMenu(false);
                        if (currentConversation) {
                          await useChatStore.getState().muteConversation(currentConversation._id);
                        }
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs hover:bg-surface-muted text-text-primary flex items-center gap-2 cursor-pointer font-medium"
                    >
                      {currentConversation?.isMuted ? <Volume2 size={13} /> : <VolumeX size={13} />}
                      {currentConversation?.isMuted ? 'Unmute notifications' : 'Mute notifications'}
                    </button>
                    <div className="border-t border-border/40 my-1" />
                    <div className="px-3.5 py-1 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">
                      Disappearing Messages
                    </div>
                    {[
                      { label: 'Off', val: 0 },
                      { label: '24 Hours', val: 86400 },
                      { label: '7 Days', val: 604800 },
                      { label: '90 Days', val: 7776000 }
                    ].map(opt => (
                      <button
                        key={opt.val}
                        onClick={async () => {
                          setShowHeaderMenu(false);
                          if (currentConversation) {
                            await useChatStore.getState().setDisappearingDuration(currentConversation._id, opt.val);
                          }
                        }}
                        className={`w-full text-left px-5 py-1.5 text-xs hover:bg-surface-muted cursor-pointer flex items-center justify-between ${
                          currentConversation?.disappearingDuration === opt.val
                            ? 'text-brand font-bold bg-brand-soft/10'
                            : 'text-text-primary font-medium'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {currentConversation?.disappearingDuration === opt.val && (
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-accent" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="hidden shrink-0 rounded-full bg-brand-soft/70 px-3 py-1 text-[11px] font-medium text-brand md:inline-flex">
                {otherUser?.isOnline ? 'Active now' : 'Direct message'}
              </div>
            </div>
          </div>
        </header>

      {chatDisabled && (
        <div className="sticky top-0 z-30 flex items-center gap-2 bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-sm text-amber-800">
          <Clock size={16} className="shrink-0" />
          <span>Old Chat avaliable but dont send new chat</span>
        </div>
      )}
      <main
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="relative min-h-0 flex-1 overflow-y-auto bg-[#fbfaf6] [background-image:linear-gradient(rgba(18,52,45,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(18,52,45,0.035)_1px,transparent_1px)] [background-size:24px_24px]"
      >
        <div className="mx-auto w-full max-w-4xl px-2 pb-6 pt-3 sm:px-5">
          {isMessagesLoading && messages.length === 0 ? (
            <div className="flex flex-col gap-4 py-6 w-full animate-pulse">
              {[...Array(6)].map((_, i) => {
                const isOwnSkeleton = i % 2 === 0;
                return (
                  <div
                    key={i}
                    className={`flex ${isOwnSkeleton ? 'justify-end' : 'justify-start'} w-full px-3`}
                  >
                    <div
                      className={`w-[60%] sm:w-[45%] h-16 rounded-2xl p-3 flex flex-col justify-between ${
                        isOwnSkeleton
                          ? 'bg-brand/10 border border-brand/5 rounded-tr-sm'
                          : 'bg-surface/30 border border-border/40 rounded-tl-sm'
                      }`}
                    >
                      <div className="h-3 bg-text-tertiary/10 rounded w-5/6" />
                      <div className="h-2 bg-text-tertiary/10 rounded w-1/4 self-end" />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full items-center justify-center py-20 text-sm text-text-tertiary">
              <div className="glass-panel max-w-sm rounded-2xl px-6 py-7 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                  <User size={24} />
                </div>
                <p className="mb-1 text-base font-semibold text-text-primary">
                  Start chatting with {otherUser?.name || otherUser?.username || 'your contact'}
                </p>
                <p className="text-xs text-text-secondary">Messages, media, reactions, and voice notes all stay here.</p>
              </div>
            </div>
          ) : (
            <>
              {isMessagesLoading && (
                <div className="flex justify-center py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-brand-accent" />
                </div>
              )}
              {messages.map((msg, index) => {
                const prevMsg = messages[index - 1];
                const nextMsg = messages[index + 1];
                
                const isOwn = msg.senderId?._id === authUser?._id || msg.senderId === authUser?._id;
                
                const isFirstInGroup = !prevMsg || 
                  (prevMsg.senderId?._id || prevMsg.senderId) !== (msg.senderId?._id || msg.senderId) ||
                  new Date(msg.createdAt) - new Date(prevMsg.createdAt) > 300000; // 5 min gap

                const isLastInGroup = !nextMsg || 
                  (nextMsg.senderId?._id || nextMsg.senderId) !== (msg.senderId?._id || msg.senderId) ||
                  new Date(nextMsg.createdAt) - new Date(msg.createdAt) > 300000;

                return (
                  <React.Fragment key={msg._id || index}>
                    {shouldShowDate(index) && (
                      <div className="sticky top-0 z-10 flex justify-center py-4">
                        <span className="rounded-full border border-border/70 bg-surface/85 px-4 py-1.5 text-[11px] font-semibold text-text-secondary shadow-sm backdrop-blur-xl">
                          {formatDateGroup(msg.createdAt)}
                        </span>
                      </div>
                    )}
                    <div 
                      id={`msg-${msg._id}`} 
                      className={`transition-colors duration-500 ${isFirstInGroup ? 'mt-4' : 'mt-[2px]'}`}
                    >
                      <MessageBubble
                        message={msg}
                        isOwn={isOwn}
                        showTimestamp={shouldShowTimestamp(index)}
                        isFirstInGroup={isFirstInGroup}
                        isLastInGroup={isLastInGroup}
                        onReply={handleReply}
                        onReact={handleReact}
                        onDelete={handleDelete}
                        onDeleteEveryone={handleDeleteEveryone}
                        onForward={handleForward}
                        onEdit={handleEdit}
                        onScrollToMessage={scrollToMessage}
                        isSelectionMode={isSelectionMode}
                        isSelected={selectedMessages.includes(msg._id)}
                        onSelect={toggleMessageSelection}
                        onEnterSelectionMode={enterSelectionMode}
                        onLoad={handleMediaLoad}
                        searchQuery={debouncedSearchQuery}
                      />
                    </div>
                  </React.Fragment>
                );
              })}
              {isTyping && (
                <div className="flex justify-start px-2 mt-2">
                  <TypingIndicator username={typingUsernames.join(', ')} />
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        <AnimatePresence>
          {isSelectionMode && (
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 w-full max-w-lg px-4"
            >
              <div className="glass-panel flex items-center justify-between rounded-2xl border border-white/60 bg-surface-glass/90 p-4 shadow-2xl">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={exitSelectionMode}
                    className="p-2 rounded-xl hover:bg-surface-muted text-text-secondary transition-colors"
                    title="Exit selection"
                  >
                    <X size={20} />
                  </button>
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-text-primary">{selectedMessages.length} selected</span>
                    <button 
                      onClick={handleSelectAll} 
                      className="text-[10px] font-medium text-brand hover:underline transition-colors text-left"
                    >
                      {selectedMessages.length === messages.length ? 'Deselect all' : 'Select all'}
                    </button>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <button 
                    onClick={handleBulkForward}
                    disabled={selectedMessages.length === 0}
                    className="btn-primary w-auto px-4 py-2"
                  >
                    <Forward size={18} />
                    <span className="text-xs font-semibold">Forward</span>
                  </button>
                  <button 
                    onClick={handleBulkDelete}
                    disabled={selectedMessages.length === 0}
                    className="icon-btn h-10 w-10 bg-surface-muted text-text-danger hover:bg-red-50"
                    title="Delete for me"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            </motion.div>
            )}
          </AnimatePresence>

          {/* Floating scroll-to-bottom button */}
          <AnimatePresence>
            {showScrollBottom && (
              <motion.button
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                onClick={() => {
                  messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                  setUnreadCountSinceScrollUp(0);
                }}
                className="absolute bottom-24 right-6 sm:right-8 z-30 w-10 h-10 bg-surface border border-border rounded-full flex items-center justify-center shadow-card text-text-secondary hover:text-text-primary hover:bg-surface-muted transition-all active:scale-95 cursor-pointer"
              >
                <ChevronDown size={20} />
                {unreadCountSinceScrollUp > 0 && (
                  <span className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-accent px-1.5 text-[10px] font-bold text-white shadow-sm">
                    {unreadCountSinceScrollUp}
                  </span>
                )}
              </motion.button>
            )}
          </AnimatePresence>
        </main>

        <div className="sticky bottom-0 z-20 shrink-0">
          <ChatInput
            onSend={handleSend}
            onSendMedia={handleSendMedia}
            disabled={isSendingMessage || chatDisabled}
            onTypingStart={handleTypingStart}
            onTypingStop={handleTypingStop}
            replyTo={replyToMessage}
            onCancelReply={() => setReplyToMessage(null)}
            editingMessage={editingMessage}
            onEditSave={handleEditSave}
            onCancelEdit={cancelEditing}
          />
        </div>

        {forwardingMessages.length > 0 && (
          <ForwardDialog
            messages={forwardingMessages}
            onClose={() => {
              setForwardingMessages([]);
              exitSelectionMode();
            }}
          />
        )}
      </div>
      <AnimatePresence>
        {showInfoPanel && (
          <ChatInfoPanel
            conversation={currentConversation}
            user={otherUser}
            messages={messages}
            onClose={() => setShowInfoPanel(false)}
            onSearchClick={() => {
              setShowSearchPanel(true);
              setShowInfoPanel(false);
            }}
          />
        )}
        {showSearchPanel && (
          <MessageSearchPanel
            messages={messages}
            query={searchQuery}
            setQuery={setSearchQuery}
            onClose={() => {
              setShowSearchPanel(false);
              setSearchQuery('');
            }}
            onScrollToMessage={scrollToMessage}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default ChatThread;
