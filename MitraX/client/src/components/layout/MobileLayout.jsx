import React, { useEffect, useState } from 'react';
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
      } catch {}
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

  return (
    <div className="h-screen flex flex-col bg-background-primary">
      <div className="flex-1 overflow-hidden">
        {children}
      </div>

      <nav className="h-16 border-t border-gray-800 bg-background-secondary/95 backdrop-blur-md flex items-center justify-around px-2 safe-area-bottom z-20">
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
            <button
              key={item.path}
              onClick={() => { navigate(item.path); if (item.path === '/notifications') setUnreadNotifs(0); }}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 px-4 rounded-xl transition-all relative ${
                active ? 'text-brand-accent' : 'text-text-tertiary hover:text-text-primary'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -top-3 w-8 h-0.5 bg-brand-accent rounded-full"
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
              <div className="relative">
                <item.icon size={20} />
                {item.path === '/notifications' && unreadNotifs > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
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
  );
};

export default MobileLayout;
