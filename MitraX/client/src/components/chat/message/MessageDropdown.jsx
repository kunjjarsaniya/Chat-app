import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Reply, SmilePlus, Forward, Copy, Info, Trash2, CheckSquare } from 'lucide-react';
import { toast } from 'react-hot-toast';

const calcDropdownPosition = (triggerRect, menuWidth, menuHeight) => {
  const gap = 4;
  let top = triggerRect.bottom + gap;
  let left = triggerRect.right - menuWidth; // Align right edges by default

  // If there's not enough room at the bottom, show it above the trigger
  if (top + menuHeight > window.innerHeight) {
    top = triggerRect.top - gap - menuHeight;
  }
  // Ensure top is not offscreen
  if (top < 8) top = 8;

  // If alignment puts the menu offscreen to the left, adjust it
  if (left < 8) {
    left = triggerRect.left;
  }
  // If it goes offscreen to the right, adjust it
  if (left + menuWidth > window.innerWidth - 8) {
    left = window.innerWidth - menuWidth - 8;
  }

  return { top, left };
};

const MessageDropdown = ({
  triggerRect,
  message,
  onReply,
  onReactTrigger,
  onForward,
  onShowInfo,
  onShowDelete,
  onEnterSelectionMode,
  onClose
}) => {
  const popupRef = useRef(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  const MENU_WIDTH = 200;
  const MENU_HEIGHT = 290; // Approximate height for 7 items

  useEffect(() => {
    if (triggerRect) {
      setPosition(calcDropdownPosition(triggerRect, MENU_WIDTH, MENU_HEIGHT));
    }
  }, [triggerRect]);

  useEffect(() => {
    const handler = (e) => {
      if (popupRef.current && !popupRef.current.contains(e.target)) {
        onClose();
      }
    };
    const t = setTimeout(() => document.addEventListener('mousedown', handler), 50);
    return () => {
      clearTimeout(t);
      document.removeEventListener('mousedown', handler);
    };
  }, [onClose]);

  const handleCopy = (e) => {
    e.stopPropagation();
    const textToCopy = message.content || message.mediaUrl || '';
    if (textToCopy) {
      navigator.clipboard.writeText(textToCopy)
        .then(() => toast.success('Copied to clipboard'))
        .catch(() => toast.error('Failed to copy'));
    } else {
      toast.error('Nothing to copy');
    }
    onClose();
  };

  const handleAction = (e, callback) => {
    e.stopPropagation();
    callback();
    onClose();
  };

  const menuItems = [
    {
      label: 'Reply',
      icon: <Reply size={15} />,
      onClick: (e) => handleAction(e, () => onReply(message))
    },
    {
      label: 'React',
      icon: <SmilePlus size={15} />,
      onClick: (e) => handleAction(e, onReactTrigger)
    },
    {
      label: 'Forward',
      icon: <Forward size={15} />,
      onClick: (e) => handleAction(e, () => onForward(message))
    },
    {
      label: 'Copy',
      icon: <Copy size={15} />,
      onClick: handleCopy
    },
    {
      label: 'Info',
      icon: <Info size={15} />,
      onClick: (e) => handleAction(e, onShowInfo)
    },
    {
      label: 'Delete',
      icon: <Trash2 size={15} className="text-text-danger" />,
      onClick: (e) => handleAction(e, onShowDelete),
      danger: true
    },
    {
      label: 'Select messages',
      icon: <CheckSquare size={15} />,
      onClick: (e) => handleAction(e, () => onEnterSelectionMode(message._id))
    }
  ];

  return createPortal(
    <div
      ref={popupRef}
      style={{
        position: 'fixed',
        top: position.top,
        left: position.left,
        zIndex: 9999,
        width: `${MENU_WIDTH}px`
      }}
      data-testid="mock-message-dropdown"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: -4 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -4 }}
        transition={{ duration: 0.12 }}
        className="bg-surface/95 backdrop-blur-md border border-border/80 rounded-2xl shadow-xl py-1.5 overflow-hidden"
      >
        {menuItems.map((item, index) => (
          <button
            key={index}
            onClick={item.onClick}
            className={`w-full flex items-center justify-between px-4 py-2 text-xs font-medium text-left transition-colors hover:bg-surface-muted/80 ${
              item.danger ? 'text-text-danger hover:bg-red-50/50' : 'text-text-primary'
            }`}
          >
            <span>{item.label}</span>
            <span className={item.danger ? 'text-text-danger' : 'text-text-secondary'}>
              {item.icon}
            </span>
          </button>
        ))}
      </motion.div>
    </div>,
    document.body
  );
};

export default MessageDropdown;
