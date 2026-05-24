import { motion } from 'framer-motion';
import { X } from 'lucide-react';

const MessageInfoModal = ({ message, onClose }) => {
  const fmtFull = (d) => new Date(d).toLocaleString('en-US', {
    hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short', year: 'numeric'
  });
  const name = (u) => (!u ? 'Unknown' : typeof u === 'object' ? (u.name || u.username || 'Unknown') : 'Unknown');

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.93, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.93, opacity: 0 }} transition={{ duration: 0.14 }}
        className="bg-surface rounded-2xl shadow-2xl border border-border w-full max-w-sm overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="text-sm font-semibold text-text-primary">Message Info</h3>
          <button onClick={onClose} className="inline-flex items-center justify-center rounded-xl text-text-secondary transition-all duration-150 hover:bg-surface-muted hover:text-text-primary h-8 w-8">
            <X size={16} />
          </button>
        </div>
        <div className="p-4 space-y-3 text-sm">
          <div><p className="text-xs text-text-tertiary mb-0.5">Sent</p><p className="text-text-primary">{fmtFull(message.createdAt)}</p></div>
          {(message.deliveredTo || []).length > 0 && (
            <div><p className="text-xs text-text-tertiary mb-0.5">Delivered</p><p className="text-text-primary">{fmtFull(message.deliveredTo[0]?.deliveredAt || message.createdAt)}</p></div>
          )}
          {(message.readBy || []).length > 0 && (
            <div><p className="text-xs text-text-tertiary mb-0.5">Read</p><p className="text-text-primary">{fmtFull(message.readBy[0]?.readAt || message.createdAt)}</p></div>
          )}
          {message.type === 'text' && message.content && (
            <div><p className="text-xs text-text-tertiary mb-0.5">Content</p><p className="text-text-primary bg-surface-muted rounded-lg p-2 text-sm">{message.content}</p></div>
          )}
          {(message.reactions || []).length > 0 && (
            <div>
              <p className="text-xs text-text-tertiary mb-1">Reactions ({message.reactions.length})</p>
              <div className="space-y-1">
                {message.reactions.map((r, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <span>{r.emoji}</span>
                    <span className="text-text-secondary">{name(r.userId)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {message.forwardedFrom && (
            <div><p className="text-xs text-text-tertiary mb-0.5">Forwarded from</p><p className="text-text-primary">{name(message.forwardedFrom)}</p></div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default MessageInfoModal;
