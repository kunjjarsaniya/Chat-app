import React, { useEffect } from 'react';
import { useFollowStore } from '../../store/useFollowStore';
import { User, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const FollowersList = ({ isOpen, onClose }) => {
  const { followers, following, isLoadingFollowers, isLoadingFollowing, followersPagination, followingPagination, getFollowers, getFollowing, removeFollower, unfollowUser } = useFollowStore();
  const [tab, setTab] = React.useState('followers');

  useEffect(() => {
    if (isOpen) {
      getFollowers(1);
      getFollowing(1);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const loadMore = () => {
    if (tab === 'followers' && followersPagination.page < followersPagination.totalPages) {
      getFollowers(followersPagination.page + 1);
    } else if (tab === 'following' && followingPagination.page < followingPagination.totalPages) {
      getFollowing(followingPagination.page + 1);
    }
  };

  const list = tab === 'followers' ? followers : following;
  const isLoading = tab === 'followers' ? isLoadingFollowers : isLoadingFollowing;
  const pagination = tab === 'followers' ? followersPagination : followingPagination;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-background-primary border border-gray-800 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md max-h-[70vh] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <div className="flex gap-4">
                <button onClick={() => setTab('followers')} className={`text-sm font-medium transition-colors ${tab === 'followers' ? 'text-brand-accent' : 'text-text-tertiary hover:text-text-primary'}`}>
                  Followers ({followersPagination.total})
                </button>
                <button onClick={() => setTab('following')} className={`text-sm font-medium transition-colors ${tab === 'following' ? 'text-brand-accent' : 'text-text-tertiary hover:text-text-primary'}`}>
                  Following ({followingPagination.total})
                </button>
              </div>
              <button onClick={onClose} className="p-1.5 text-text-secondary hover:text-text-primary hover:bg-gray-800 rounded-full transition-colors">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {isLoading && list.length === 0 ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-6 h-6 animate-spin text-brand" />
                </div>
              ) : list.length === 0 ? (
                <div className="text-center py-10 text-text-tertiary text-sm">
                  {tab === 'followers' ? 'No followers yet' : 'Not following anyone'}
                </div>
              ) : (
                <div className="space-y-1">
                  {list.map((item) => (
                    <div key={item._id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-background-secondary/20 transition-colors">
                      <div className="w-9 h-9 rounded-full overflow-hidden border border-gray-700 shrink-0 bg-gray-800">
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
                      {tab === 'followers' ? (
                        <button onClick={() => removeFollower(item._id)}
                          className="text-xs text-text-tertiary hover:text-red-500 px-2.5 py-1.5 rounded-lg hover:bg-red-950/20 transition-colors shrink-0">
                          Remove
                        </button>
                      ) : (
                        <button onClick={() => unfollowUser(item._id)}
                          className="text-xs text-text-tertiary hover:text-red-500 px-2.5 py-1.5 rounded-lg hover:bg-red-950/20 transition-colors shrink-0">
                          Unfollow
                        </button>
                      )}
                    </div>
                  ))}
                  {pagination.page < pagination.totalPages && (
                    <button onClick={loadMore} className="w-full text-center text-sm text-brand hover:text-brand-light py-3 transition-colors">
                      Load more
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default FollowersList;
