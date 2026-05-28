import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MessageSquare, Search, User, Bell, Phone, Calendar, Settings, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';
import { axiosInstance } from '../../lib/axios';
import { getSocket } from '../../lib/socket';
import { useAuthStore } from '../../store/useAuthStore';

const mobileNavItems = [
  { path: '/', icon: MessageSquare, label: 'Chats' },
  { path: '/discover', icon: Search, label: 'Discover' },
  { path: '/notifications', icon: Bell, label: 'Alerts' },
  { path: '/profile', icon: User, label: 'Profile' },
];

const sidebarNavItems = [
  { path: '/', icon: MessageSquare, label: 'Messages' },
  { path: '/discover', icon: Search, label: 'Discover' },
  { path: '/notifications', icon: Bell, label: 'Alerts' },
  { path: '/calls', icon: Phone, label: 'Calls' },
  { path: '/events', icon: Calendar, label: 'Events' },
  { path: '/profile', icon: Settings, label: 'Settings' },
];

const MobileLayout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { authUser, logout } = useAuthStore();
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

  useEffect(() => {
    const htmlElement = document.documentElement;
    if (isChatPage) {
      htmlElement.classList.remove('layout-zoom');
    } else {
      htmlElement.classList.add('layout-zoom');
    }
    return () => {
      htmlElement.classList.remove('layout-zoom');
    };
  }, [isChatPage]);

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[1500px] flex-col overflow-hidden border-x border-border/40 bg-background-primary md:h-screen md:flex-row">
      {/* Desktop Vertical Sidebar */}
      <aside className={`fixed left-0 top-0 h-full hidden md:flex flex-col py-6 border-r border-border/80 bg-surface shadow-[0_0_20px_rgba(18,52,45,0.02)] z-50 transition-all duration-300 ${
        isChatPage ? 'w-20' : 'w-64'
      }`}>
        <div className={`flex items-center mb-8 transition-all duration-300 ${
          isChatPage ? 'px-5 justify-center' : 'px-6 gap-3'
        }`}>
          <div className="w-10 h-10 bg-brand rounded-xl flex items-center justify-center text-white shadow-md shadow-brand/10 shrink-0">
            <MessageSquare className="w-5 h-5 fill-white/10 text-brand-accent" />
          </div>
          {!isChatPage && (
            <div className="animate-in fade-in duration-200">
              <h1 className="font-display text-lg font-bold text-brand leading-none">MitraX</h1>
              <p className="text-[10px] font-semibold text-text-tertiary uppercase tracking-wider mt-0.5">Premium Messaging</p>
            </div>
          )}
        </div>

        <nav className="flex-1 px-4 space-y-1.5">
          {sidebarNavItems.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                onClick={() => { navigate(item.path); if (item.path === '/notifications') setUnreadNotifs(0); }}
                className={`w-full flex items-center rounded-xl font-medium transition-all duration-200 cursor-pointer text-left ${
                  isChatPage 
                    ? 'px-0 justify-center h-11 w-11 mx-auto' 
                    : 'px-4 py-3 gap-3.5'
                } ${
                  active 
                    ? 'text-white bg-brand shadow-md shadow-brand/10 font-semibold' 
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-muted/60'
                }`}
                title={isChatPage ? item.label : undefined}
              >
                <div className="relative flex items-center justify-center">
                  <item.icon size={18} className={active ? 'text-white' : 'text-text-secondary'} />
                  {item.path === '/notifications' && unreadNotifs > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-text-danger px-1 text-[9px] font-bold text-white">
                      {unreadNotifs > 9 ? '9+' : unreadNotifs}
                    </span>
                  )}
                </div>
                {!isChatPage && (
                  <span className="text-xs font-semibold animate-in fade-in duration-200">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User profile card at the bottom */}
        <div className="px-4 mt-auto pt-4 border-t border-border/60">
          <div 
            onClick={() => navigate('/profile')}
            className={`flex items-center rounded-xl hover:bg-surface-muted/65 cursor-pointer transition-all border border-transparent hover:border-border/30 ${
              isChatPage ? 'p-0 h-11 w-11 justify-center mx-auto' : 'p-2.5 gap-3'
            }`}
            title={isChatPage ? authUser?.name || 'Profile' : undefined}
          >
            <div className="w-9 h-9 rounded-full overflow-hidden border border-border/85 shrink-0 bg-surface-muted">
              {authUser?.avatarUrl ? (
                <img src={authUser.avatarUrl} alt={authUser.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-brand-soft/20 text-brand">
                  <User size={16} />
                </div>
              )}
            </div>
            {!isChatPage && (
              <>
                <div className="overflow-hidden flex-1 min-w-0 animate-in fade-in duration-200">
                  <p className="text-xs font-bold text-text-primary truncate leading-none">{authUser?.name || 'User'}</p>
                  <p className="text-[10px] text-text-tertiary truncate mt-1">@{authUser?.username || 'username'}</p>
                </div>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    logout();
                  }}
                  className="p-1.5 hover:bg-red-50 text-text-tertiary hover:text-text-danger rounded-lg transition-colors cursor-pointer shrink-0"
                  title="Logout"
                >
                  <LogOut size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`relative min-h-0 flex-1 overflow-hidden transition-all duration-300 bg-background-primary ${
        isChatPage ? 'md:ml-20' : 'md:ml-64'
      }`}>
        {children}
      </div>

      {/* Mobile Bottom Navigation Bar (hidden on mobile chat page) */}
      <nav className={`safe-area-bottom z-20 min-h-16 items-center justify-around border-t border-border/80 bg-surface-glass px-2 shadow-[0_-12px_40px_rgba(18,52,45,0.08)] backdrop-blur-xl md:hidden ${
        isChatPage ? 'hidden' : 'flex'
      }`}>
        {mobileNavItems.map((item) => {
          const active = isActive(item.path);
          return (
            <button
              key={item.path}
              onClick={() => { navigate(item.path); if (item.path === '/notifications') setUnreadNotifs(0); }}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-2xl px-3 py-2 transition-all duration-150 ${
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
  );
};

export default MobileLayout;
