import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import EmojiPicker from 'emoji-picker-react';

const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

const calcPosition = (triggerRect, popupWidth, popupHeight) => {
  const gap = 8;
  let top = triggerRect.top - gap - popupHeight;
  let bottomSpace = window.innerHeight - triggerRect.bottom - gap;
  let left = triggerRect.left + triggerRect.width / 2 - popupWidth / 2;

  if (top < 0) {
    top = triggerRect.bottom + gap;
  } else if (bottomSpace < popupHeight && triggerRect.top > popupHeight + gap) {
    top = triggerRect.top - gap - popupHeight;
  }

  if (left < 8) left = 8;
  if (left + popupWidth > window.innerWidth - 8) left = window.innerWidth - popupWidth - 8;

  return { top, left };
};

const ReactionPicker = ({ triggerRect, onReact, onClose, currentUserReaction }) => {
  const [showFullPicker, setShowFullPicker] = useState(false);
  const popupRef = useRef(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (triggerRect) {
      setPosition(calcPosition(triggerRect, showFullPicker ? 340 : 280, showFullPicker ? 420 : 56));
    }
  }, [triggerRect, showFullPicker]);

  useEffect(() => {
    const handler = (e) => {
      if (popupRef.current && !popupRef.current.contains(e.target)) {
        onClose();
      }
    };
    const t = setTimeout(() => document.addEventListener('mousedown', handler), 50);
    return () => { clearTimeout(t); document.removeEventListener('mousedown', handler); };
  }, [onClose]);

  const handleEmojiClick = (emoji) => {
    onReact(emoji);
    onClose();
  };

  const handlePickerSelect = (emojiData) => {
    onReact(emojiData.emoji);
    onClose();
  };

  const selectedEmoji = currentUserReaction?.emoji || null;

  return createPortal(
    <div ref={popupRef} style={{ position: 'fixed', top: position.top, left: position.left, zIndex: 9999 }}>
      <AnimatePresence mode="wait">
        {!showFullPicker ? (
          <motion.div
            key="quick-bar"
            initial={{ opacity: 0, scale: 0.85, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 8 }}
            transition={{ duration: 0.12 }}
            className="bg-surface border border-border rounded-2xl shadow-2xl p-1.5 flex items-center gap-0.5"
          >
            {QUICK_EMOJIS.map(emoji => (
              <button
                key={emoji}
                onClick={() => handleEmojiClick(emoji)}
                className={`text-2xl leading-none transition-all duration-100 px-1 py-0.5 rounded-lg hover:scale-125 active:scale-95 ${
                  emoji === selectedEmoji ? 'bg-brand-soft scale-110' : 'hover:bg-surface-muted'
                }`}
              >
                {emoji}
              </button>
            ))}
            <div className="w-px h-7 bg-border mx-1" />
            <button
              onClick={(e) => { e.stopPropagation(); setShowFullPicker(true); }}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface-muted hover:bg-border text-text-secondary font-bold text-lg transition-all"
            >
              +
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="full-picker"
            initial={{ opacity: 0, scale: 0.9, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 8 }}
            transition={{ duration: 0.12 }}
            className="bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-3 py-2 border-b border-border">
              <span className="text-xs font-semibold text-text-primary">Pick an emoji</span>
              <button
                onClick={() => setShowFullPicker(false)}
                className="text-xs text-brand font-medium hover:underline"
              >
                Back
              </button>
            </div>
            <EmojiPicker
              onEmojiClick={handlePickerSelect}
              lazyLoadEmojis
              searchPlaceholder="Search emoji..."
              width={320}
              height={360}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
};

export default ReactionPicker;
