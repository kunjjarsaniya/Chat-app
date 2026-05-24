import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MessageCircle, Search, User, Bell } from 'lucide-react';
import { motion } from 'framer-motion';
import { axiosInstance } from '../../lib/axios';
import { getSocket } from '../../lib/socket';

const navItems = [
  { path: '/', icon: MessageCircle, label: 'Chats' },
  { path: '/discover', icon: Search, label: 'Discover' },
  { path: '/notifications', icon: Bell, label: 'Alerts' },
  { path: '/profile', icon: User, label: 'Profile' },
];

const MobileLayout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await axiosInstance.get('/notifications/unread-count');
        setUnreadNotifs(res.data.count);
      } catch {
        // Ignore unread badge failures; navigation should remain usable.
      }
    };
    fetchUnread();

    const socket = getSocket();
    if (socket) {
      socket.on('notification:new', () => {
        setUnreadNotifs(prev => prev + 1);
      });
    }
    return () => { socket?.off('notification:new'); };
  }, []);

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };
  const isChatPage = location.pathname.startsWith('/chat/');

  return (
    <div className="h-screen flex flex-col md:flex-row bg-background-primary overflow-hidden w-full max-w-[1500px] shadow-2xl mx-auto border-x border-border/40">
      {/* Desktop Vertical Nav Rail */}
      <nav className="hidden md:flex flex-col w-20 border-r border-border/80 bg-surface-glass backdrop-blur-xl items-center py-6 gap-6 z-20 shadow-[12px_0_40px_rgba(18,52,45,0.04)]">
        <div className="w-10 h-10 bg-brand rounded-xl flex items-center justify-center text-sm font-bold text-white shadow-card shadow-brand/15 mb-4 select-none">
          MX
        </div>
        <div className="flex-1 flex flex-col gap-4 w-full px-2">
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                onClick={() => { navigate(item.path); if (item.path === '/notifications') setUnreadNotifs(0); }}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-3 transition-all duration-150 group cursor-pointer ${
                  active ? 'text-brand bg-brand-soft/40 font-semibold' : 'text-text-tertiary hover:bg-surface-muted hover:text-text-primary'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="desktop-nav-indicator"
                    className="absolute left-0 w-1 h-8 rounded-r-full bg-brand-accent"
                    transition={{ type: 'spring', stiffness: 560, damping: 36 }}
                  />
                )}
                <div className="relative">
                  <item.icon size={20} className="transition-transform group-hover:scale-105" />
                  {item.path === '/notifications' && unreadNotifs > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-text-danger px-1 text-[9px] font-bold text-white">
                      {unreadNotifs > 9 ? '9+' : unreadNotifs}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 overflow-hidden relative">
        {children}
      </div>

      {/* Mobile Bottom Navigation Bar (hidden on mobile chat page) */}
      <nav className={`md:hidden min-h-16 border-t border-border/80 bg-surface-glass backdrop-blur-xl items-center justify-around px-2 safe-area-bottom z-20 shadow-[0_-12px_40px_rgba(18,52,45,0.08)] ${
        isChatPage ? 'hidden' : 'flex'
      }`}>
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
            <button
              key={item.path}
              onClick={() => { navigate(item.path); if (item.path === '/notifications') setUnreadNotifs(0); }}
              className={`relative flex min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-2 transition-all duration-150 ${
                active ? 'text-brand font-semibold' : 'text-text-tertiary hover:bg-surface-muted hover:text-text-primary'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -top-2 h-0.5 w-8 rounded-full bg-brand-accent"
                  transition={{ type: 'spring', stiffness: 560, damping: 36 }}
                />
              )}
              <div className="relative">
                <item.icon size={20} />
                {item.path === '/notifications' && unreadNotifs > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-text-danger px-1 text-[9px] font-bold text-white">
                    {unreadNotifs > 9 ? '9+' : unreadNotifs}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );};

export default MobileLayout;
