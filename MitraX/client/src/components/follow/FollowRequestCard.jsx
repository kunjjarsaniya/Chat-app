import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFollowStore } from '../../store/useFollowStore';
import { User, Check, X, Loader2, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

const FollowRequestCard = ({ request }) => {
  const navigate = useNavigate();
  const { acceptFollowRequest, declineFollowRequest } = useFollowStore();
  const [loadingAccept, setLoadingAccept] = useState(false);
  const [loadingDecline, setLoadingDecline] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const user = request.user;

  const handleAccept = async () => {
    setLoadingAccept(true);
    try {
      await acceptFollowRequest(request._id);
      setDismissed(true);
    } finally {
      setLoadingAccept(false);
    }
  };

  const handleDecline = async () => {
    setLoadingDecline(true);
    try {
      await declineFollowRequest(request._id);
      setDismissed(true);
    } finally {
      setLoadingDecline(false);
    }
  };

  if (dismissed) return null;

  const timeAgo = () => {
    const diff = Date.now() - new Date(request.createdAt).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className="flex items-center gap-3 p-4 rounded-xl bg-background-secondary/20 border border-gray-800/50"
    >
      <button onClick={() => navigate(`/user/${user.username}`)} className="w-10 h-10 rounded-full overflow-hidden border border-gray-700 shrink-0 bg-gray-800">
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <User size={18} className="text-text-secondary" />
          </div>
        )}
      </button>

      <div className="flex-1 min-w-0" onClick={() => navigate(`/user/${user.username}`)}>
        <p className="text-sm font-medium text-text-primary truncate cursor-pointer hover:underline">{user.name}</p>
        <p className="text-xs text-text-tertiary truncate">@{user.username}</p>
        {user.bio && <p className="text-xs text-text-secondary mt-1 line-clamp-1">{user.bio}</p>}
        <div className="flex items-center gap-1 mt-1 text-text-tertiary">
          <Clock size={10} />
          <span className="text-[10px]">{timeAgo()}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button onClick={handleAccept} disabled={loadingAccept}
          className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-lg transition-colors disabled:opacity-50"
        >
          {loadingAccept ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
        </button>
        <button onClick={handleDecline} disabled={loadingDecline}
          className="bg-gray-800 hover:bg-gray-700 text-text-secondary p-2 rounded-lg transition-colors disabled:opacity-50"
        >
          {loadingDecline ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />}
        </button>
      </div>
    </motion.div>
  );
};

export default FollowRequestCard;
