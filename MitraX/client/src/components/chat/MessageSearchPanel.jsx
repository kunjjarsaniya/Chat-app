import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Search, ChevronUp, ChevronDown, MessageSquare, Image, FileText, Link } from 'lucide-react';

const MessageSearchPanel = ({ messages, query, setQuery, onClose, onScrollToMessage }) => {
  const [filter, setFilter] = useState('all');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(handler);
  }, [query]);

  // Filter messages based on type and query
  const filteredMessages = messages.filter((msg) => {
    if (msg.deletedForEveryone) return false;

    // Filter by type
    if (filter === 'media') {
      if (msg.type !== 'image' && msg.type !== 'video') return false;
    } else if (filter === 'docs') {
      if (msg.type !== 'file') return false;
    } else if (filter === 'links') {
      if (msg.type !== 'text') return false;
      const hasLink = /https?:\/\/[^\s]+/.test(msg.content || '');
      if (!hasLink) return false;
    }

    // Filter by query text
    if (debouncedQuery.trim()) {
      const contentMatch = msg.content && msg.content.toLowerCase().includes(debouncedQuery.toLowerCase());
      return !!contentMatch;
    }

    return true;
  });

  // Reset active index when query or filter changes
  useEffect(() => {
    setActiveIndex(filteredMessages.length > 0 ? filteredMessages.length - 1 : -1);
  }, [debouncedQuery, filter, filteredMessages.length]);

  const handlePrevMatch = () => {
    if (filteredMessages.length === 0) return;
    const nextIdx = activeIndex === 0 ? filteredMessages.length - 1 : activeIndex - 1;
    setActiveIndex(nextIdx);
    onScrollToMessage(filteredMessages[nextIdx]._id);
  };

  const handleNextMatch = () => {
    if (filteredMessages.length === 0) return;
    const nextIdx = activeIndex === filteredMessages.length - 1 ? 0 : activeIndex + 1;
    setActiveIndex(nextIdx);
    onScrollToMessage(filteredMessages[nextIdx]._id);
  };

  const selectMatch = (index, msgId) => {
    setActiveIndex(index);
    onScrollToMessage(msgId);
  };

  const highlightText = (text, highlight) => {
    if (!highlight || !highlight.trim()) return text;
    const parts = text.split(new RegExp(`(${highlight.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi'));
    return parts.map((part, index) =>
      part.toLowerCase() === highlight.toLowerCase() ? (
        <mark key={index} className="bg-brand-accent/30 text-brand-dark px-0.5 rounded-sm font-semibold">{part}</mark>
      ) : (
        part
      )
    );
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).toLowerCase();
  };

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 220 }}
      className="fixed inset-y-0 right-0 z-50 lg:relative lg:inset-auto w-full sm:w-80 lg:w-[25%] xl:w-[20%] border-l border-border/80 bg-surface-glass backdrop-blur-xl h-full flex flex-col shrink-0 shadow-2xl select-none"
    >
      {/* Header */}
      <header className="h-16 border-b border-border/80 flex items-center justify-between px-4 shrink-0 bg-surface/90">
        <h2 className="text-sm font-semibold tracking-tight text-text-primary flex items-center gap-2">
          <Search size={16} className="text-brand-accent" />
          Search Messages
        </h2>
        <button
          onClick={onClose}
          className="icon-btn h-9 w-9 cursor-pointer"
          title="Close search"
        >
          <X size={18} />
        </button>
      </header>

      {/* Search Input Area */}
      <div className="p-4 border-b border-border/60 bg-surface/30 space-y-3 shrink-0">
        <div className="relative flex items-center">
          <Search size={14} className="absolute left-3 text-text-tertiary" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search in chat..."
            className="w-full pl-9 pr-20 py-2.5 bg-surface border border-border/70 rounded-xl text-xs text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 transition-all"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-12 text-text-tertiary hover:text-text-primary p-1.5 rounded-full hover:bg-black/5"
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* Match Counter & Jump Buttons */}
        {query && filteredMessages.length > 0 && (
          <div className="flex items-center justify-between text-xs text-text-secondary bg-surface border border-border/50 rounded-xl p-2">
            <span>
              {activeIndex + 1} of {filteredMessages.length} results
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrevMatch}
                className="p-1 rounded hover:bg-surface-muted text-text-secondary hover:text-text-primary transition-colors"
                title="Previous match"
              >
                <ChevronUp size={16} />
              </button>
              <button
                onClick={handleNextMatch}
                className="p-1 rounded hover:bg-surface-muted text-text-secondary hover:text-text-primary transition-colors"
                title="Next match"
              >
                <ChevronDown size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex border-b border-border/40 text-[10px] font-semibold bg-surface/20 shrink-0 overflow-x-auto scrollbar-none">
        {[
          { id: 'all', label: 'All', icon: MessageSquare },
          { id: 'media', label: 'Media', icon: Image },
          { id: 'docs', label: 'Docs', icon: FileText },
          { id: 'links', label: 'Links', icon: Link }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`flex-1 py-3 px-1 text-center border-b-2 transition-all flex items-center justify-center gap-1 cursor-pointer ${
                filter === tab.id
                  ? 'border-brand text-brand bg-brand-soft/10'
                  : 'border-transparent text-text-tertiary hover:text-text-primary'
              }`}
            >
              <Icon size={12} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Results List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-none">
        {filteredMessages.length > 0 ? (
          filteredMessages.map((msg, index) => {
            const isSelected = index === activeIndex;
            return (
              <div
                key={msg._id}
                onClick={() => selectMatch(index, msg._id)}
                className={`p-3 rounded-xl border transition-all cursor-pointer text-left ${
                  isSelected
                    ? 'bg-brand/5 border-brand ring-2 ring-brand/10 shadow-sm'
                    : 'bg-surface border-border/60 hover:bg-surface-muted/30'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold text-brand uppercase tracking-wider">
                    {msg.senderId?.name || 'Contact'}
                  </span>
                  <span className="text-[9px] text-text-tertiary">
                    {formatTime(msg.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">
                  {msg.type === 'image' ? '📷 Photo' : msg.type === 'video' ? '🎬 Video' : msg.type === 'audio' ? '🎵 Audio' : msg.type === 'file' ? '📄 Document' : ''}
                  {msg.content && (
                    <span className={msg.type !== 'text' ? ' ml-1' : ''}>
                      {highlightText(msg.content, debouncedQuery)}
                    </span>
                  )}
                </p>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 text-text-tertiary text-xs">
            <Search size={24} className="mx-auto mb-2 opacity-40 text-brand" />
            {query ? 'No matches found' : 'Type to search messages'}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default MessageSearchPanel;
