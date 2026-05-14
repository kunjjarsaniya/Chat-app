import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFollowStore } from '../store/useFollowStore';
import { axiosInstance } from '../lib/axios';
import { Bell, Loader2, Inbox, User, UserPlus, Check, X, Clock, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import FollowRequestCard from '../components/follow/FollowRequestCard';

const NotificationItem = ({ notification }) => {
  const navigate = useNavigate();
  const user = notification.fromUserId;
  if (!user) return null;

  const timeAgo = () => {
    const diff = Date.now() - new Date(notification.createdAt).getTime();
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
      case 'follow_accepted': return <Check size={16} className="text-green-500" />;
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
      className={`flex items-center gap-3 p-3 rounded-xl transition-colors cursor-pointer ${notification.read ? 'opacity-70' : 'bg-background-secondary/10'}`}
      onClick={() => navigate(`/user/${user.username}`)}
    >
      <div className="w-10 h-10 rounded-full overflow-hidden border border-gray-700 shrink-0 bg-gray-800">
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
      } finally {
        setLoading(false);
      }
    };
    fetchNotifications();
  }, []);

  const allEmpty = !loading && notifications.length === 0 && followRequests.length === 0;

  return (
    <div className="h-full flex flex-col bg-background-primary overflow-hidden">
      <header className="h-16 border-b border-gray-800 bg-background-secondary/50 backdrop-blur-md flex items-center gap-3 px-4 sm:px-6 z-10 shrink-0">
        <Bell size={20} className="text-brand-accent" />
        <h1 className="text-xl font-semibold tracking-tight">Alerts</h1>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-lg mx-auto p-4 sm:p-6 space-y-4">
          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-brand" /></div>
          ) : allEmpty ? (
            <div className="flex items-center justify-center h-full min-h-[60vh]">
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center max-w-md p-8">
                <div className="w-16 h-16 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Inbox size={28} className="text-text-tertiary" />
                </div>
                <h2 className="text-xl font-semibold mb-2">No notifications</h2>
                <p className="text-text-secondary text-sm">When someone follows you, you will see it here.</p>
              </motion.div>
            </div>
          ) : (
            <>
              {followRequests.length > 0 && (
                <>
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-medium text-text-primary">Follow Requests</h2>
                    <span className="text-xs text-text-tertiary bg-gray-800 px-2 py-0.5 rounded-full">
                      {followRequests.length} pending
                    </span>
                  </div>
                  {followRequests.map((request) => (
                    <FollowRequestCard key={request._id} request={request} />
                  ))}
                </>
              )}

              {notifications.length > 0 && (
                <>
                  {followRequests.length > 0 && <div className="border-t border-gray-800/50 pt-4" />}
                  <h2 className="text-sm font-medium text-text-primary">History</h2>
                  {notifications.map((n) => (
                    <NotificationItem key={n._id} notification={n} />
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Notifications;
