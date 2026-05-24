import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Forward, Loader2 } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';

const ForwardDialog = ({ messages, onClose }) => {
  const { conversations, forwardMessage } = useChatStore();
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(null);

  const filtered = conversations.filter(c => {
    if (!search.trim()) return true;
    const name = c.otherUser?.name || c.otherUser?.username || '';
    return name.toLowerCase().includes(search.toLowerCase());
  });

  const handleForward = async (conversationId) => {
    setSending(conversationId);
    try {
      // Forward each message sequentially or in parallel? Parallel is faster.
      await Promise.all(messages.map(m => forwardMessage(m._id, conversationId)));
      onClose();
    } catch {
      setSending(null);
    }
  };

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const previewText = messages.length === 1 
    ? (messages[0].type === 'image' ? '📷 Photo'
      : messages[0].type === 'video' ? '🎬 Video'
      : messages[0].type === 'audio' ? '🎵 Audio'
      : messages[0].type === 'file' ? '📄 Document'
      : messages[0].content || 'Message')
    : `${messages.length} messages`;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2 }}
          className="bg-surface border border-border rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Forward size={18} className="text-brand" />
              <h3 className="font-semibold text-text-primary">Forward {messages.length > 1 ? `${messages.length} messages` : 'message'}</h3>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-surface-muted transition-colors"
            >
              <X size={18} className="text-text-secondary" />
            </button>
          </div>

          {/* Message preview */}
          <div className="px-4 py-2 bg-surface-muted/50 border-b border-border">
            <p className="text-xs text-text-tertiary mb-0.5">Content</p>
            <p className="text-sm text-text-primary truncate">
              {previewText}
            </p>
          </div>

          {/* Search */}
          <div className="px-4 py-2 border-b border-border">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-9 pr-3 py-2 bg-surface-muted rounded-lg text-sm text-text-primary placeholder:text-text-tertiary border border-border focus:outline-none focus:ring-1 focus:ring-brand"
                autoFocus
              />
            </div>
          </div>

          {/* Conversation list */}
          <div className="max-h-[300px] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-text-tertiary">No conversations found</p>
              </div>
            ) : (
              filtered.map(c => (
              <button
                  key={c._id}
                  onClick={() => handleForward(c._id)}
                  disabled={sending !== null}
                  className="group w-full flex items-center gap-3 px-4 py-3 hover:bg-surface-muted transition-colors text-left disabled:opacity-50"
                >
                  <div className="relative shrink-0">
                    {c.otherUser?.avatarUrl ? (
                      <img
                        src={c.otherUser.avatarUrl}
                        alt={c.otherUser?.name || 'User'}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-brand-soft flex items-center justify-center">
                        <span className="text-sm font-bold text-brand">
                          {(c.otherUser?.name || c.otherUser?.username || '?')[0].toUpperCase()}
                        </span>
                      </div>
                    )}
                    {c.otherUser?.isOnline && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-brand-accent border-2 border-surface rounded-full" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">
                      {c.otherUser?.name || c.otherUser?.username || 'Unknown'}
                    </p>
                    <p className="text-xs text-text-tertiary truncate">
                      @{c.otherUser?.username || ''}
                    </p>
                  </div>
                  {sending === c._id ? (
                    <Loader2 size={16} className="text-brand animate-spin shrink-0" />
                  ) : (
                    <div className="px-3 py-1 bg-brand-soft text-brand text-[10px] font-bold rounded-full opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      SEND
                    </div>
                  )}
                </button>
              ))
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ForwardDialog;
