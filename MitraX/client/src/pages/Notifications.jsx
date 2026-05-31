import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFollowStore } from '../store/useFollowStore';
import { axiosInstance } from '../lib/axios';
import { Bell, Loader2, Inbox, User, UserPlus, Check, ChevronRight, X } from 'lucide-react';
import { motion } from 'framer-motion';
import FollowRequestCard from '../components/follow/FollowRequestCard';

const NotificationItem = ({ notification, onDelete }) => {
  const navigate = useNavigate();
  const user = notification.fromUserId;
  if (!user) return null;

  const timeAgo = () => {
    const diff = new Date().getTime() - new Date(notification.createdAt).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(notification.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getIcon = () => {
    switch (notification.type) {
      case 'follow_request': return <UserPlus size={16} className="text-amber-500" />;
      case 'follow_accepted': return <Check size={16} className="text-brand-accent" />;
      default: return <Bell size={16} />;
    }
  };

  const getText = () => {
    switch (notification.type) {
      case 'follow_request': return 'sent you a follow request';
      case 'follow_accepted': return 'accepted your follow request';
      default: return '';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.14 }}
      className={`list-row group flex items-center gap-3 p-3 cursor-pointer ${notification.read ? 'opacity-75' : 'bg-brand-soft/45'}`}
      onClick={() => navigate(`/user/${user.username}`)}
    >
      <div className="w-10 h-10 rounded-xl overflow-hidden border border-border shrink-0 bg-surface-muted">
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center"><User size={18} className="text-text-secondary" /></div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-text-primary">
          <span className="font-medium">{user.name}</span>{' '}
          <span className="text-text-secondary">{getText()}</span>
        </p>
        <div className="flex items-center gap-1 mt-0.5 text-text-tertiary">
          {getIcon()}
          <span className="text-[10px]">{timeAgo()}</span>
        </div>
      </div>
      <ChevronRight size={16} className="text-text-tertiary shrink-0" />
      <button
        onClick={(e) => { e.stopPropagation(); onDelete?.(notification._id); }}
        className="icon-btn h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-surface-muted"
      >
        <X size={14} />
      </button>
    </motion.div>
  );
};

const Notifications = () => {
  const { followRequests, getPendingRequests } = useFollowStore();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPendingRequests();
    const fetchNotifications = async () => {
      try {
        const res = await axiosInstance.get('/notifications?limit=50');
        setNotifications(res.data.notifications);
        await axiosInstance.put('/notifications/read');
      } catch {
        // Keep the page usable even if notification sync fails.
      } finally {
        setLoading(false);
      }
    };
    fetchNotifications();
  }, [getPendingRequests]);

  const allEmpty = !loading && notifications.length === 0 && followRequests.length === 0;

  const deleteNotification = async (id) => {
    const prev = notifications;
    setNotifications(prev => prev.filter(n => n._id !== id));
    try {
      await axiosInstance.delete(`/notifications/${id}`);
    } catch {
      setNotifications(prev);
    }
  };

  const clearNotifications = async () => {
    const prev = notifications;
    setNotifications([]);
    try {
      await axiosInstance.delete('/notifications/clear');
    } catch {
      setNotifications(prev);
    }
  };

  return (
    <div className="app-page">
      <header className="app-header gap-3">
        <Bell size={20} className="text-brand" />
        <h1 className="text-xl font-semibold tracking-tight">Alerts</h1>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="content-wrap max-w-3xl space-y-5">
          <section className="glass-panel rounded-2xl px-5 py-5 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="section-kicker">Inbox</p>
                <h2 className="mt-1 text-2xl font-semibold text-text-primary">Follow requests and activity updates in one place.</h2>
              </div>
              <div className="flex gap-3 text-sm">
                <div className="soft-card min-w-[120px] px-4 py-3">
                  <p className="text-xs text-text-tertiary">Pending</p>
                  <p className="mt-1 text-lg font-semibold text-text-primary">{followRequests.length}</p>
                </div>
                <div className="soft-card min-w-[120px] px-4 py-3">
                  <p className="text-xs text-text-tertiary">History</p>
                  <p className="mt-1 text-lg font-semibold text-text-primary">{notifications.length}</p>
                </div>
              </div>
            </div>
          </section>

          {loading ? (
            <div className="soft-card flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-brand-accent" /></div>
          ) : allEmpty ? (
            <div className="flex items-center justify-center h-full min-h-[60vh]">
              <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.16 }} className="empty-state max-w-md p-8">
                <div className="w-16 h-16 bg-surface-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Inbox size={28} className="text-text-tertiary" />
                </div>
                <h2 className="text-xl font-semibold mb-2">No notifications</h2>
                <p className="text-text-secondary text-sm">When someone follows you, you will see it here.</p>
              </motion.div>
            </div>
          ) : (
            <>
              {followRequests.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-medium text-text-primary">Follow Requests</h2>
                    <span className="text-xs text-text-tertiary bg-surface-muted px-2 py-0.5 rounded-full">
                      {followRequests.length} pending
                    </span>
                  </div>
                  <div className="space-y-3">
                    {followRequests.map((request) => (
                      <FollowRequestCard key={request._id} request={request} />
                    ))}
                  </div>
                </section>
              )}

              {notifications.length > 0 && (
                <section className="space-y-3">
                  {followRequests.length > 0 && <div className="border-t border-border/70 pt-4" />}
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-medium text-text-primary">Recent Activity</h2>
                    <button onClick={clearNotifications} className="text-xs text-text-tertiary hover:text-text-danger transition-colors">
                      Clear All
                    </button>
                  </div>
                  <div className="soft-card p-2 sm:p-3">
                    <div className="space-y-2">
                      {notifications.map((n) => (
                        <NotificationItem key={n._id} notification={n} onDelete={deleteNotification} />
                      ))}
                    </div>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Notifications;
