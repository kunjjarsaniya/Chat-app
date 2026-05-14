import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { axiosInstance } from '../lib/axios';
import { useFollowStore } from '../store/useFollowStore';
import { useChatStore } from '../store/useChatStore';
import { ArrowLeft, User, Calendar, Loader2, Users, MessageCircle, Clock, X, UserPlus, UserCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

const UserProfile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { followStatus, sendFollowRequest, cancelFollowRequest, unfollowUser, getFollowStatus } = useFollowStore();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      setNotFound(false);
      try {
        const res = await axiosInstance.get(`/users/${username}`);
        setUser(res.data);
        getFollowStatus(res.data._id);
      } catch (error) {
        if (error.response?.status === 404) {
          setNotFound(true);
        } else {
          toast.error('Failed to load profile');
        }
      } finally {
        setLoading(false);
      }
    };
    if (username) fetchUser();
  }, [username]);

  const formatLastSeen = (date) => {
    if (!date) return 'Unknown';
    const now = Date.now();
    const diff = now - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    return `${months}mo ago`;
  };

  const formatMemberSince = (date) => {
    return new Date(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const { getOrCreateConversation } = useChatStore();

  const status = user ? followStatus[user._id] || 'none' : 'none';

  const [messageLoading, setMessageLoading] = useState(false);

  const handleMessage = async () => {
    if (!user) return;
    setMessageLoading(true);
    try {
      const conversation = await getOrCreateConversation(user._id);
      navigate(`/chat/${conversation._id}`);
    } catch {
    } finally {
      setMessageLoading(false);
    }
  };

  const handleFollowAction = async () => {
    if (!user) return;
    setActionLoading(true);
    try {
      switch (status) {
        case 'none':
        case 'follows-you':
          await sendFollowRequest(user._id);
          break;
        case 'pending-sent':
          await cancelFollowRequest(user._id);
          break;
        case 'following':
        case 'mutual':
          await unfollowUser(user._id);
          break;
      }
      await getFollowStatus(user._id);
    } finally {
      setActionLoading(false);
    }
  };

  const getActionButton = () => {
    const baseClass = "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all";

    switch (status) {
      case 'none':
        return (
          <button onClick={handleFollowAction} disabled={actionLoading} className={`${baseClass} bg-brand hover:bg-brand-dark text-white`}>
            {actionLoading ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
            Follow
          </button>
        );
      case 'pending-sent':
        return (
          <button onClick={handleFollowAction} disabled={actionLoading} className={`${baseClass} bg-amber-500/10 text-amber-500 border border-amber-500/30 hover:bg-amber-500/20`}>
            {actionLoading ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />}
            Cancel Request
          </button>
        );
      case 'pending-received':
        return (
          <button disabled className={`${baseClass} bg-gray-800 text-text-tertiary cursor-not-allowed`}>
            <Clock size={16} />
            Pending
          </button>
        );
      case 'following':
        return (
          <button onClick={handleFollowAction} disabled={actionLoading} className={`${baseClass} group border border-gray-700 text-text-secondary hover:border-red-500/50 hover:text-red-500 hover:bg-red-950/20`}>
            {actionLoading ? <Loader2 size={16} className="animate-spin" /> : null}
            <span className="group-hover:hidden"><UserCheck size={16} /> Following</span>
            <span className="hidden group-hover:inline"><X size={16} /> Unfollow</span>
          </button>
        );
      case 'mutual':
        return (
          <button onClick={handleFollowAction} disabled={actionLoading} className={`${baseClass} group border border-brand-accent/30 text-brand-accent hover:border-red-500/50 hover:text-red-500 hover:bg-red-950/20`}>
            {actionLoading ? <Loader2 size={16} className="animate-spin" /> : null}
            <span className="group-hover:hidden"><UserCheck size={16} /> Mutual</span>
            <span className="hidden group-hover:inline"><X size={16} /> Unfollow</span>
          </button>
        );
      case 'follows-you':
        return (
          <button onClick={handleFollowAction} disabled={actionLoading} className={`${baseClass} group border border-gray-700 text-text-secondary hover:border-red-500/50 hover:text-red-500 hover:bg-red-950/20`}>
            {actionLoading ? <Loader2 size={16} className="animate-spin" /> : null}
            <span className="group-hover:hidden"><UserCheck size={16} /> Follows You</span>
            <span className="hidden group-hover:inline"><X size={16} /> Unfollow</span>
          </button>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col bg-background-primary">
        <header className="h-16 border-b border-gray-800 bg-background-secondary/50 backdrop-blur-md flex items-center px-4 sm:px-6 z-10 shrink-0">
          <button onClick={() => navigate(-1)} className="p-2 text-text-secondary hover:text-text-primary hover:bg-gray-800 rounded-full transition-colors">
            <ArrowLeft size={20} />
          </button>
        </header>
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand" />
        </main>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="h-full flex flex-col bg-background-primary">
        <header className="h-16 border-b border-gray-800 bg-background-secondary/50 backdrop-blur-md flex items-center px-4 sm:px-6 z-10 shrink-0">
          <button onClick={() => navigate(-1)} className="p-2 text-text-secondary hover:text-text-primary hover:bg-gray-800 rounded-full transition-colors">
            <ArrowLeft size={20} />
          </button>
        </header>
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="text-center max-w-sm">
            <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <User size={28} className="text-text-secondary" />
            </div>
            <h2 className="text-xl font-semibold mb-2">User not found</h2>
            <p className="text-text-secondary text-sm mb-6">No user with the username "@{username}" exists.</p>
            <button onClick={() => navigate('/')} className="btn-primary w-auto px-6 inline-flex items-center gap-2">
              Go Home
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background-primary overflow-hidden">
      <header className="h-16 border-b border-gray-800 bg-background-secondary/50 backdrop-blur-md flex items-center justify-between px-4 sm:px-6 z-10 shrink-0">
        <button onClick={() => navigate(-1)} className="p-2 text-text-secondary hover:text-text-primary hover:bg-gray-800 rounded-full transition-colors">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-semibold tracking-tight">@{user.username}</h1>
        <div className="w-10" />
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-lg mx-auto p-4 sm:p-8">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="flex flex-col items-center">
              <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-gray-700">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                    <User size={40} className="text-text-secondary" />
                  </div>
                )}
              </div>

              {user.isOnline !== undefined && (
                <div className="flex items-center gap-2 mt-4">
                  {user.isOnline ? (
                    <>
                      <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                      <span className="text-xs font-medium text-green-500">Online</span>
                    </>
                  ) : (
                    <span className="text-xs text-text-tertiary">Last seen {formatLastSeen(user.lastSeen)}</span>
                  )}
                </div>
              )}
            </div>

            <div className="text-center space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-text-primary">{user.name}</h2>
                <p className="text-text-secondary">@{user.username}</p>
              </div>

              {user.bio && (
                <p className="text-text-secondary text-sm max-w-sm mx-auto leading-relaxed">{user.bio}</p>
              )}

              {user.followersCount !== undefined && (
                <div className="flex items-center justify-center gap-8 pt-2">
                  <div className="text-center">
                    <p className="text-lg font-bold text-text-primary">{user.followersCount || 0}</p>
                    <p className="text-xs text-text-tertiary">Followers</p>
                  </div>
                  <div className="w-px h-10 bg-gray-800" />
                  <div className="text-center">
                    <p className="text-lg font-bold text-text-primary">{user.followingCount || 0}</p>
                    <p className="text-xs text-text-tertiary">Following</p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-center gap-1.5 text-text-tertiary text-sm pt-2">
                <Calendar size={14} />
                <span>Joined {formatMemberSince(user.createdAt)}</span>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              {getActionButton()}
              <button
                onClick={handleMessage}
                disabled={messageLoading}
                className="btn-secondary flex-1 flex items-center justify-center gap-2"
              >
                {messageLoading ? <Loader2 size={16} className="animate-spin" /> : <MessageCircle size={16} />}
                Message
              </button>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default UserProfile;
