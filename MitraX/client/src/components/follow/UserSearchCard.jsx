import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFollowStore } from '../../store/useFollowStore';
import { User, UserPlus, Check, X, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

const UserSearchCard = ({ user }) => {
  const navigate = useNavigate();
  const { sendFollowRequest, cancelFollowRequest, unfollowUser, acceptFollowRequest, declineFollowRequest, followRequests } = useFollowStore();
  const [loading, setLoading] = useState(false);

  const status = user.followStatus || 'none';

  const handleAction = async (action) => {
    setLoading(true);
    try {
      switch (action) {
        case 'follow':
          await sendFollowRequest(user._id);
          break;
        case 'cancel':
          await cancelFollowRequest(user._id);
          break;
        case 'unfollow':
          await unfollowUser(user._id);
          break;
        case 'accept': {
          const pendingReq = followRequests.find(r => r.user?._id === user._id);
          if (pendingReq) await acceptFollowRequest(pendingReq._id);
          break;
        }
        case 'decline': {
          const declReq = followRequests.find(r => r.user?._id === user._id);
          if (declReq) await declineFollowRequest(declReq._id);
          break;
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const renderActionButton = () => {
    switch (status) {
      case 'none':
        return (
          <button onClick={() => handleAction('follow')} disabled={loading} className="btn-primary py-1.5 px-4 text-xs w-auto flex items-center gap-1.5">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
            Follow
          </button>
        );
      case 'pending-sent':
        return (
          <button onClick={() => handleAction('cancel')} disabled={loading} className="btn-secondary py-1.5 px-4 text-xs w-auto flex items-center gap-1.5 border-amber-500/30 text-amber-500 hover:bg-amber-500/10">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
            Pending
          </button>
        );
      case 'pending-received':
        return (
          <div className="flex items-center gap-1.5">
            <button onClick={() => handleAction('accept')} disabled={loading} className="bg-brand hover:bg-brand-light text-white py-1.5 px-3 rounded-lg text-xs flex items-center gap-1 transition-colors">
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              Accept
            </button>
            <button onClick={() => handleAction('decline')} disabled={loading} className="bg-surface-muted hover:bg-surface text-text-secondary py-1.5 px-3 rounded-lg text-xs flex items-center gap-1 transition-colors">
              <X size={14} />
            </button>
          </div>
        );
      case 'following':
      case 'mutual':
        return (
          <button onClick={() => handleAction('unfollow')} disabled={loading}
            className="group py-1.5 px-4 text-xs w-auto flex items-center gap-1.5 rounded-lg border border-border bg-transparent text-text-secondary hover:border-text-danger/50 hover:text-text-danger hover:bg-red-50 transition-all"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : null}
            <span className="group-hover:hidden">{status === 'mutual' ? 'Mutual' : 'Following'}</span>
            <span className="hidden group-hover:inline">{<><X size={14} /> Unfollow</>}</span>
          </button>
        );
      case 'follows-you':
        return (
          <span className="text-xs text-text-tertiary bg-surface-muted py-1.5 px-3 rounded-lg">Follows you</span>
        );
      default:
        return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.14 }}
      className="list-row flex items-center gap-3 p-3 cursor-pointer group"
      onClick={() => navigate(`/user/${user.username}`)}
    >
      <div className="w-11 h-11 rounded-xl overflow-hidden border border-border shrink-0 bg-surface-muted">
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <User size={20} className="text-text-secondary" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-text-primary truncate">{user.name}</p>
          {user.isOnline && <span className="w-1.5 h-1.5 rounded-full bg-brand-accent shrink-0" />}
        </div>
        <p className="text-xs text-text-tertiary truncate">@{user.username}</p>
      </div>

      <div onClick={(e) => e.stopPropagation()} className="shrink-0">
        {renderActionButton()}
      </div>
    </motion.div>
  );
};

export default UserSearchCard;
