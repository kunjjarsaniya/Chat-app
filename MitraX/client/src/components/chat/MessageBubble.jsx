import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, CheckCheck, Forward, XCircle, SmilePlus, Reply, ChevronDown } from 'lucide-react';

import { useAuthStore } from '../../store/useAuthStore';
import MessageInfoModal from './message/MessageInfoModal';
import MessageMedia from './message/MessageMedia';
import ReactionPopup from './message/ReactionPopup';
import ReactionPicker from './message/ReactionPicker';
import MessageDropdown from './message/MessageDropdown';

const fmt = (d) => {
  const date = new Date(d);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).toLowerCase();
};

const highlightText = (text, highlight) => {
  if (!highlight || !highlight.trim()) {
    return text;
  }
  const parts = text.split(new RegExp(`(${highlight.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi'));
  return parts.map((part, index) =>
    part.toLowerCase() === highlight.toLowerCase() ? (
      <mark key={index} className="bg-brand-accent/30 text-brand-dark px-0.5 rounded-sm font-semibold">{part}</mark>
    ) : (
      part
    )
  );
};

const MessageBubble = ({
  message, isOwn, showTimestamp, isFirstInGroup, isLastInGroup,
  onReply, onReact, onDelete, onDeleteEveryone, onForward, onEdit, onScrollToMessage,
  isSelectionMode, isSelected, onSelect, onEnterSelectionMode, onLoad, searchQuery
}) => {
  const currentUserId = useAuthStore((s) => s.authUser?._id);

  const [showReactionPopup, setShowReactionPopup] = useState(false);
  const [reactionPopupData, setReactionPopupData] = useState(null);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [pickerTriggerRect, setPickerTriggerRect] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dropdownTriggerRect, setDropdownTriggerRect] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const bubbleRef = useRef(null);
  const longPressTimer = useRef(null);

  const onTouchStart = (e) => {
    if (isSelectionMode) return;
    const target = e.currentTarget;
    longPressTimer.current = setTimeout(() => {
      const rect = target.getBoundingClientRect();
      setDropdownTriggerRect(rect);
      setShowDropdown(true);
      if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate(50);
      }
    }, 600);
  };

  const onTouchEnd = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  };

  const hasUserReactedWith = (emoji) => {
    if (!currentUserId) return false;
    return (message.reactions || []).some(
      r => (r.userId?._id || r.userId) === currentUserId && r.emoji === emoji
    );
  };

  const statusIcon = () => {
    if (!isOwn) return null;
    const isRead = (message.readBy || []).length > 0;
    const isDelivered = (message.deliveredTo || []).length > 0;
    if (isRead) return <CheckCheck size={14} className="text-brand-accent" />;
    if (isDelivered) return <CheckCheck size={14} className="text-white/60" />;
    return <Check size={14} className="text-white/60" />;
  };

  const replyPreview = (() => {
    const r = message.replyTo;
    if (!r) return null;
    if (r.deletedForEveryone) return { senderName: r.senderId?.name || 'Unknown', content: 'Original message unavailable', isDeleted: true, id: null };
    const content = r.type === 'image' ? '📷 Photo'
      : r.type === 'video' ? '🎬 Video'
      : r.type === 'audio' ? '🎵 Audio'
      : r.type === 'file' ? '📄 Document'
      : r.content || '';
    return { senderName: r.senderId?.name || 'Unknown', content, isDeleted: false, id: r._id };
  })();

  const groupedReactions = (message.reactions || []).reduce((acc, r) => {
    const ex = acc.find(e => e.emoji === r.emoji);
    ex ? ex.count++ : acc.push({ emoji: r.emoji, count: 1 });
    return acc;
  }, []);

  const currentUserReaction = (message.reactions || []).find(
    r => (r.userId?._id || r.userId) === currentUserId
  );

  const hasMedia = message.type && message.type !== 'text' && message.mediaUrl;
  const hasReactions = groupedReactions.length > 0;

  const bubbleRadius = isOwn
    ? `${isFirstInGroup ? 'rounded-2xl rounded-tr-[4px]' : 'rounded-2xl'}`
    : `${isFirstInGroup ? 'rounded-2xl rounded-tl-[4px]' : 'rounded-2xl'}`;

  if (message.deletedForEveryone) {
    return (
      <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} px-3 py-0.5`}>
        <div className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs italic border ${
          isOwn ? 'bg-brand/20 text-white/50 border-brand/20' : 'bg-surface text-text-tertiary border-border'
        }`}>
          <XCircle size={12} role="img" aria-label="" aria-hidden="false" />
          <span>This message was deleted</span>
        </div>
      </div>
    );
  }

  if (message.type === 'system') {
    return (
      <div className="flex justify-center my-3 px-3">
        <span className="text-[11px] font-semibold text-text-secondary bg-surface-glass backdrop-blur-xl border border-border/70 shadow-sm px-4 py-1.5 rounded-full text-center max-w-[85%] leading-relaxed">
          {message.content}
        </span>
      </div>
    );
  }

  return (
    <>
      <div className="relative overflow-hidden group">
        <div
          onTouchEnd={onTouchEnd}
          onTouchMove={onTouchEnd}
          onClick={() => isSelectionMode && onSelect?.(message._id)}
          className={`flex ${isOwn ? 'justify-end' : 'justify-start'} px-3 py-0.5 relative ${isSelected ? 'bg-brand/5' : ''}`}
        >
          <div className="relative flex items-center w-full" style={{ justifyContent: isOwn ? 'flex-end' : 'flex-start' }}>
            {isSelectionMode && (
              <label className={`mr-3 transition-all duration-300 ${isOwn ? 'order-last ml-3 mr-0' : ''} cursor-pointer`}>
                <input
                  type="checkbox"
                  checked={!!isSelected}
                  onChange={() => onSelect?.(message._id)}
                  className="sr-only"
                />
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? 'bg-brand border-brand' : 'border-border'}`}
                >
                  {isSelected && <Check size={12} className="text-white" strokeWidth={3} />}
                </div>
              </label>
            )}

            <div className={`flex items-center gap-1 group/bubble max-w-[78%] md:max-w-[50%] ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} flex-1 min-w-0`}>
                {(message.isForwarded || message.forwardedFrom) && (
                  <p className={`text-[11px] font-semibold text-brand/80 mb-0.5 flex items-center gap-1 italic ${isOwn ? 'mr-2' : 'ml-2'}`}>
                    <Forward size={11} className="shrink-0" role="img" aria-label="" aria-hidden="false" /> Forwarded
                  </p>
                )}

                <div
                  ref={bubbleRef}
                  onTouchStart={onTouchStart}
                  onTouchEnd={onTouchEnd}
                  onTouchMove={onTouchEnd}
                  className={`relative text-sm leading-relaxed overflow-visible w-fit max-w-full ${isOwn ? 'bg-brand text-white shadow-sm' : 'bg-surface text-text-primary border border-border/60 shadow-sm'} ${bubbleRadius} ${hasMedia ? '' : 'px-3 pt-1.5 pb-2'}`}
                  style={{ wordBreak: 'break-word' }}
                >
                  {!isSelectionMode && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const rect = e.currentTarget.getBoundingClientRect();
                        setDropdownTriggerRect(rect);
                        setShowDropdown(true);
                      }}
                      className={`absolute top-1.5 right-1.5 p-1 rounded-md transition-all duration-200 opacity-0 group-hover:opacity-100 shadow-sm cursor-pointer z-10 ${
                        isOwn 
                          ? 'bg-brand/90 hover:bg-brand-light text-white/80 hover:text-white' 
                          : 'bg-surface/90 hover:bg-surface-muted text-text-secondary hover:text-text-primary border border-border/50'
                      }`}
                      title="More"
                    >
                      <ChevronDown size={14} />
                    </button>
                  )}

                  {isFirstInGroup && (
                    <div className={`absolute top-0 w-3 h-3 ${isOwn ? '-right-1.5' : '-left-1.5'} z-10 pointer-events-none`}>
                      <svg viewBox="0 0 12 12" className={`w-full h-full ${isOwn ? 'text-brand' : 'text-surface'}`} fill="currentColor">
                        <path d={isOwn ? 'M0 0 C 4 0, 8 2, 12 12 L 12 0 Z' : 'M12 0 C 8 0, 4 2, 0 12 L 0 0 Z'} />
                      </svg>
                    </div>
                  )}

                  <section className="relative rounded-[inherit] overflow-hidden w-full h-full flex flex-col">
                    {replyPreview && (
                      <div
                        onClick={() => replyPreview.id && onScrollToMessage?.(replyPreview.id)}
                        className={`flex flex-col mb-1.5 pl-3 border-l-[3px] rounded-sm py-1 transition-colors ${replyPreview.id ? 'cursor-pointer hover:bg-black/5' : ''} ${isOwn ? 'border-white/40 bg-white/10' : 'border-brand bg-brand-soft/30'}`}
                      >
                        <span className={`text-[11px] font-bold truncate ${isOwn ? 'text-white/90' : 'text-brand'}`}>{replyPreview.senderName}</span>
                        <span className={`text-[11px] truncate leading-tight ${replyPreview.isDeleted ? 'italic opacity-60' : ''} ${isOwn ? 'text-white/70' : 'text-text-secondary'}`}>{replyPreview.content}</span>
                      </div>
                    )}

                    {hasMedia && <MessageMedia message={message} isOwn={isOwn} onLoad={onLoad} />}

                    {message.content && (
                      hasMedia ? (
                        <div className="px-3 pt-1 pb-2 relative">
                          <span className="whitespace-pre-wrap text-[15px]">{highlightText(message.content, searchQuery)}</span>
                        </div>
                      ) : (
                        <div className="relative break-words leading-relaxed text-[15px]">
                          <span className="whitespace-pre-wrap inline">{highlightText(message.content, searchQuery)}</span>
                          <span className="inline-block w-[4.5rem] h-4 shrink-0 pointer-events-none align-bottom"></span>
                        </div>
                      )
                    )}

                    <div className={`flex items-center gap-1 select-none ${hasMedia && !message.content ? 'absolute bottom-2 right-2 px-1.5 py-0.5 rounded-lg bg-black/30 backdrop-blur-md' : 'absolute bottom-0.5 right-1'}`}>
                      {message.editedAt && (
                        <span className={`text-[10px] italic pr-0.5 ${isOwn ? 'text-white/60' : 'text-text-tertiary'}`}>(edited)</span>
                      )}
                      <span className={`text-[10px] font-medium ${hasMedia && !message.content ? 'text-white/90' : isOwn ? 'text-white/70' : 'text-text-tertiary'}`}>
                        {fmt(message.createdAt)}
                      </span>
                      {isOwn && <span className="inline-flex items-center">{statusIcon()}</span>}
                    </div>
                  </section>
                </div>

                {hasReactions && (
                  <div className={`flex flex-wrap gap-1 -mt-2.5 z-10 ${isOwn ? 'justify-end pr-3' : 'justify-start pl-3'}`}>
                    {groupedReactions.map((r, i) => {
                      const userHasThis = hasUserReactedWith(r.emoji);
                      return (
                        <button
                          key={i}
                          onClick={(e) => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            const reactors = (message.reactions || []).filter(ru => ru.emoji === r.emoji);
                            setReactionPopupData({
                              triggerRect: rect,
                              emoji: r.emoji,
                              reactors,
                              currentUserId,
                              onRemove: () => onReact?.(message._id, r.emoji),
                            });
                            setShowReactionPopup(true);
                          }}
                          className={`inline-flex items-center gap-1.5 bg-surface border rounded-full px-2 py-0.5 shadow-sm ring-2 ring-background-primary ${
                            userHasThis
                              ? 'border-brand ring-brand/20 bg-brand-soft/40'
                              : 'border-border'
                          }`}
                          style={{ fontSize: '13px' }}
                        >
                          <span>{r.emoji}</span>
                          {r.count > 1 && (
                            <span className={`text-[10px] font-extrabold ${userHasThis ? 'text-brand' : 'text-text-secondary'}`}>
                              {r.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {!isSelectionMode && (
                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1 mx-1 shrink-0">
                  {isOwn ? (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onReply?.(message);
                        }}
                        className="p-1.5 rounded-full hover:bg-surface-muted text-text-secondary transition-colors"
                        title="Reply"
                      >
                        <Reply size={16} role="img" aria-label="" aria-hidden="false" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          setPickerTriggerRect(rect);
                          setShowReactionPicker(true);
                        }}
                        className="p-1.5 rounded-full hover:bg-surface-muted text-text-secondary transition-colors"
                        title="React"
                      >
                        <SmilePlus size={16} role="presentation" aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          setPickerTriggerRect(rect);
                          setShowReactionPicker(true);
                        }}
                        className="p-1.5 rounded-full hover:bg-surface-muted text-text-secondary transition-colors"
                        title="React"
                      >
                        <SmilePlus size={16} role="presentation" aria-hidden="true" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onReply?.(message);
                        }}
                        className="p-1.5 rounded-full hover:bg-surface-muted text-text-secondary transition-colors"
                        title="Reply"
                      >
                        <Reply size={16} role="img" aria-label="" aria-hidden="false" />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showReactionPopup && reactionPopupData && (
        <ReactionPopup
          triggerRect={reactionPopupData.triggerRect}
          emoji={reactionPopupData.emoji}
          reactors={reactionPopupData.reactors}
          currentUserId={currentUserId}
          onRemove={reactionPopupData.onRemove}
          onClose={() => setShowReactionPopup(false)}
        />
      )}

      {showReactionPicker && pickerTriggerRect && (
        <ReactionPicker
          triggerRect={pickerTriggerRect}
          onReact={(emoji) => onReact?.(message._id, emoji)}
          onClose={() => setShowReactionPicker(false)}
          currentUserReaction={currentUserReaction}
        />
      )}

      {showDropdown && dropdownTriggerRect && (
        <MessageDropdown
          triggerRect={dropdownTriggerRect}
          message={message}
          onReply={onReply}
          onReactTrigger={() => {
            setPickerTriggerRect(dropdownTriggerRect);
            setShowReactionPicker(true);
          }}
          onForward={onForward}
          onShowInfo={() => setShowInfoModal(true)}
          onShowDelete={() => setShowDeleteConfirm(true)}
          onEnterSelectionMode={onEnterSelectionMode}
          onClose={() => setShowDropdown(false)}
        />
      )}

      <AnimatePresence>
        {showInfoModal && <MessageInfoModal message={message} onClose={() => setShowInfoModal(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface border border-border rounded-3xl p-6 shadow-2xl max-w-sm w-full"
            >
              <h3 className="text-base font-bold text-text-primary mb-2">Delete message?</h3>
              <p className="text-xs text-text-secondary mb-6 leading-relaxed">
                Are you sure you want to delete this message?
              </p>
              <div className="flex flex-col gap-2">
                {isOwn && onDeleteEveryone && (
                  <button
                    onClick={() => {
                      onDeleteEveryone(message._id);
                      setShowDeleteConfirm(false);
                    }}
                    className="w-full py-2.5 px-4 bg-text-danger hover:bg-red-700 text-white font-semibold rounded-xl text-xs transition-colors shadow-sm cursor-pointer"
                  >
                    Delete for Everyone
                  </button>
                )}
                <button
                  onClick={() => {
                    onDelete?.(message._id);
                    setShowDeleteConfirm(false);
                  }}
                  className="w-full py-2.5 px-4 bg-brand hover:bg-brand-light text-white font-semibold rounded-xl text-xs transition-colors shadow-sm cursor-pointer"
                >
                  Delete for Me
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="w-full py-2.5 px-4 bg-surface-muted hover:bg-border/40 text-text-primary font-semibold rounded-xl text-xs transition-colors border border-border/60 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default MessageBubble;
