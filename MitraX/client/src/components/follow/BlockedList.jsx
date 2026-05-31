import { useEffect } from 'react';
import { useFollowStore } from '../../store/useFollowStore';
import { User, Loader2, X, ShieldOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const BlockedList = ({ isOpen, onClose }) => {
  const { blockedUsers, isLoadingBlocked, getBlockedUsers, unblockUser } = useFollowStore();

  useEffect(() => {
    if (isOpen) {
      getBlockedUsers();
    }
  }, [isOpen, getBlockedUsers]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="modal-backdrop items-end justify-center sm:items-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel flex max-h-[76vh] w-full flex-col overflow-hidden rounded-t-2xl sm:max-w-md sm:rounded-2xl"
          >
            <div className="flex items-center justify-between p-4 border-b border-border/80">
              <h2 className="text-sm font-semibold text-text-primary">Blocked Users</h2>
              <button onClick={onClose} className="icon-btn h-9 w-9">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {isLoadingBlocked ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-6 h-6 animate-spin text-brand-accent" />
                </div>
              ) : blockedUsers.length === 0 ? (
                <div className="text-center py-10 text-text-tertiary text-sm">
                  No blocked users
                </div>
              ) : (
                <div className="space-y-1">
                  {blockedUsers.map((item) => (
                    <div key={item._id} className="list-row flex items-center gap-3 p-2.5">
                      <div className="avatar-frame h-9 w-9 shrink-0">
                        {item.avatarUrl ? (
                          <img src={item.avatarUrl} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <User size={16} className="text-text-secondary" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-text-primary truncate">{item.name}</p>
                        <p className="text-xs text-text-tertiary truncate">@{item.username}</p>
                      </div>
                      <button onClick={() => unblockUser(item._id)}
                        className="flex items-center gap-1.5 text-xs text-text-danger hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors shrink-0">
                        <ShieldOff size={14} />
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default BlockedList;
