import { useRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';

const calcPosition = (triggerRect, w, h) => {
  let top = triggerRect.top - h - 8;
  let left = triggerRect.left + triggerRect.width / 2 - w / 2;

  if (top < 4) {
    top = triggerRect.bottom + 8;
  }
  if (left < 8) left = 8;
  if (left + w > window.innerWidth - 8) left = window.innerWidth - w - 8;
  if (top + h > window.innerHeight - 8) {
    top = triggerRect.top - h - 8;
  }

  return { top, left };
};

const name = (u) => {
  if (!u) return 'Unknown';
  if (typeof u === 'object') return u.name || u.username || 'Unknown';
  return 'Unknown';
};

const ReactionPopup = ({ triggerRect, emoji, reactors, currentUserId, onRemove, onClose }) => {
  const popupRef = useRef(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  const count = reactors.length;
  const popupHeight = 60 + count * 32;

  useEffect(() => {
    if (triggerRect) {
      setPosition(calcPosition(triggerRect, 200, Math.min(popupHeight, 320)));
    }
  }, [triggerRect, popupHeight]);

  useEffect(() => {
    const handler = (e) => {
      if (popupRef.current && !popupRef.current.contains(e.target)) onClose();
    };
    const keyHandler = (e) => { if (e.key === 'Escape') onClose(); };
    const t = setTimeout(() => {
      document.addEventListener('mousedown', handler);
      document.addEventListener('keydown', keyHandler);
    }, 50);
    return () => {
      clearTimeout(t);
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', keyHandler);
    };
  }, [onClose]);

  return createPortal(
    <motion.div
      ref={popupRef}
      initial={{ opacity: 0, scale: 0.85, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.85, y: 8 }}
      transition={{ duration: 0.12 }}
      style={{ position: 'fixed', top: position.top, left: position.left, zIndex: 9999 }}
      className="min-w-[160px] overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
    >
      <div className="px-3 py-2 border-b border-border/50 flex items-center gap-2 bg-surface-muted/50">
        <span className="text-lg">{emoji}</span>
        <span className="text-xs font-semibold text-text-secondary">{count}</span>
      </div>
      <div className="py-1 max-h-[260px] overflow-y-auto">
        {reactors.map((r, i) => {
          const isCurrentUser = (r.userId?._id || r.userId) === currentUserId;
          return (
            <div key={i} className={`flex items-center justify-between px-3 py-1.5 ${isCurrentUser ? 'bg-brand-soft/40' : ''}`}>
              <span className={`text-sm ${isCurrentUser ? 'font-semibold text-brand' : 'text-text-primary'}`}>
                {isCurrentUser ? 'You' : name(r.userId)}
              </span>
            </div>
          );
        })}
      </div>
      {reactors.some(r => (r.userId?._id || r.userId) === currentUserId) && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); onClose(); }}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 border-t border-border/50 text-sm text-red-500 hover:bg-red-50 transition-colors font-medium"
        >
          Click to remove
        </button>
      )}
    </motion.div>,
    document.body
  );
};

export default ReactionPopup;
