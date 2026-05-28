import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { axiosInstance } from '../lib/axios';
import { useFollowStore } from '../store/useFollowStore';
import { useChatStore } from '../store/useChatStore';
import { ArrowLeft, User, Calendar, Loader2, MessageCircle, X, UserPlus, UserCheck, ShieldBan, ShieldOff } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

const UserProfile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { followStatus, sendFollowRequest, cancelFollowRequest, unfollowUser, getFollowStatus, unblockUser, acceptFollowRequest, declineFollowRequest, followRequests, getPendingRequests } = useFollowStore();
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
        getPendingRequests();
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
  }, [username, getPendingRequests, getFollowStatus]);

  const formatLastSeen = (date) => {
    if (!date) return 'Unknown';
    const now = new Date().getTime();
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
    } catch (error) {
      if (!error?.response?.data?.message) {
        toast.error('Failed to start conversation');
      }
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
        case 'blocked':
          await unblockUser(user._id);
          break;
      }
      await getFollowStatus(user._id);
    } finally {
      setActionLoading(false);
    }
  };

  const getActionButton = () => {
  const baseClass = "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-semibold transition-all";

    switch (status) {
      case 'none':
        return (
          <button onClick={handleFollowAction} disabled={actionLoading} className={`${baseClass} bg-brand hover:bg-brand-light text-white`}>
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
      case 'pending-received': {
        const pendingReq = followRequests.find(r => r.user?._id === user._id);
        return (
          <div className="flex gap-2 flex-1">
            <button
              onClick={async () => {
                if (!pendingReq) return;
                setActionLoading(true);
                await acceptFollowRequest(pendingReq._id);
                await getFollowStatus(user._id);
                setActionLoading(false);
              }}
              disabled={actionLoading}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-semibold transition-all bg-brand hover:bg-brand-light text-white"
            >
              {actionLoading ? <Loader2 size={16} className="animate-spin" /> : <UserCheck size={16} />}
              Accept
            </button>
            <button
              onClick={async () => {
                if (!pendingReq) return;
                setActionLoading(true);
                await declineFollowRequest(pendingReq._id);
                await getFollowStatus(user._id);
                setActionLoading(false);
              }}
              disabled={actionLoading}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-semibold transition-all border border-border text-text-secondary hover:bg-surface-muted"
            >
              {actionLoading ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />}
              Decline
            </button>
          </div>
        );
      }
      case 'following':
        return (
          <button onClick={handleFollowAction} disabled={actionLoading} className={`${baseClass} group border border-border text-text-secondary hover:border-text-danger/50 hover:text-text-danger hover:bg-red-50`}>
            {actionLoading ? <Loader2 size={16} className="animate-spin" /> : null}
            <span className="group-hover:hidden"><UserCheck size={16} /> Following</span>
            <span className="hidden group-hover:inline"><X size={16} /> Unfollow</span>
          </button>
        );
      case 'mutual':
        return (
          <button onClick={handleFollowAction} disabled={actionLoading} className={`${baseClass} group border border-brand-accent/40 text-brand hover:border-text-danger/50 hover:text-text-danger hover:bg-red-50`}>
            {actionLoading ? <Loader2 size={16} className="animate-spin" /> : null}
            <span className="group-hover:hidden"><UserCheck size={16} /> Mutual</span>
            <span className="hidden group-hover:inline"><X size={16} /> Unfollow</span>
          </button>
        );
      case 'follows-you':
        return (
          <button onClick={handleFollowAction} disabled={actionLoading} className={`${baseClass} group border border-border text-text-secondary hover:border-text-danger/50 hover:text-text-danger hover:bg-red-50`}>
            {actionLoading ? <Loader2 size={16} className="animate-spin" /> : null}
            <span className="group-hover:hidden"><UserCheck size={16} /> Follows You</span>
            <span className="hidden group-hover:inline"><X size={16} /> Unfollow</span>
          </button>
        );
      case 'blocked':
        return (
          <button onClick={handleFollowAction} disabled={actionLoading} className={`${baseClass} bg-text-danger/10 text-text-danger border border-text-danger/30 hover:bg-text-danger/20`}>
            {actionLoading ? <Loader2 size={16} className="animate-spin" /> : <ShieldOff size={16} />}
            Unblock
          </button>
        );
      case 'blocked-you':
        return (
          <button disabled className={`${baseClass} bg-surface-muted text-text-tertiary cursor-not-allowed`}>
            <ShieldBan size={16} />
            Blocked You
          </button>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="app-page">
        <header className="app-header">
          <button onClick={() => navigate(-1)} className="icon-btn h-10 w-10">
            <ArrowLeft size={20} />
          </button>
        </header>
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand-accent" />
        </main>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="app-page">
        <header className="app-header">
          <button onClick={() => navigate(-1)} className="icon-btn h-10 w-10">
            <ArrowLeft size={20} />
          </button>
        </header>
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="text-center max-w-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-muted">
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
    <div className="app-page">
      <header className="app-header justify-between">
        <button onClick={() => navigate(-1)} className="icon-btn h-10 w-10">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-semibold tracking-tight">@{user.username}</h1>
        <div className="w-10" />
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="content-wrap max-w-lg">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16 }} className="space-y-6">
            <div className="flex flex-col items-center">
              <div className="h-28 w-28 overflow-hidden rounded-2xl border-4 border-border">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-surface-muted flex items-center justify-center">
                    <User size={40} className="text-text-secondary" />
                  </div>
                )}
              </div>

              {user.isOnline !== undefined && (
                <div className="flex items-center gap-2 mt-4">
                  {user.isOnline ? (
                    <>
                      <span className="w-2.5 h-2.5 rounded-full bg-brand-accent" />
                      <span className="text-xs font-medium text-brand">Online</span>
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
                  <div className="w-px h-10 bg-border" />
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
