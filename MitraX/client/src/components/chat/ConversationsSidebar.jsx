import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useChatStore } from '../../store/useChatStore';
import { LogOut, Search, MessageCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import ConversationCard from './ConversationCard';

const ConversationsSkeleton = ({ isCollapsed }) => {
  return (
    <div className={`space-y-2 w-full ${isCollapsed ? 'flex flex-col items-center' : ''}`}>
      {[...Array(6)].map((_, i) => (
        <div
          key={i}
          className={`flex items-center gap-3 p-3 py-2.5 w-full rounded-xl border border-transparent bg-surface/5 animate-pulse ${
            isCollapsed ? 'justify-center px-1' : ''
          }`}
        >
          <div className="w-12 h-12 rounded-xl bg-text-tertiary/15 shrink-0" />
          {!isCollapsed && (
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex justify-between items-center">
                <div className="h-3.5 bg-text-tertiary/15 rounded-md w-1/3" />
                <div className="h-2.5 bg-text-tertiary/15 rounded-md w-12" />
              </div>
              <div className="h-3 bg-text-tertiary/10 rounded-md w-2/3" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const ConversationsSidebar = ({ className = '' }) => {
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const { authUser, logout } = useAuthStore();
  const {
    conversations,
    isConversationsLoading,
    getConversations,
    joinConversationRooms,
    isSidebarCollapsed,
    toggleSidebarCollapsed,
    setSidebarCollapsed
  } = useChatStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  // Handle auto-collapse on tablet resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768 && window.innerWidth < 1024) {
        setSidebarCollapsed(true);
      } else if (window.innerWidth >= 1024) {
        setSidebarCollapsed(false);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [setSidebarCollapsed]);

  useEffect(() => {
    if (authUser) {
      getConversations();
    }
  }, [authUser, getConversations]);

  useEffect(() => {
    if (conversations.length > 0) {
      joinConversationRooms();
    }
  }, [conversations.length, joinConversationRooms]);

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const filteredConversations = conversations.filter((c) => {
    const name = c.otherUser?.name || '';
    const username = c.otherUser?.username || '';
    return (
      name.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
      username.toLowerCase().includes(debouncedQuery.toLowerCase())
    );
  });

  return (
    <div
      className={`h-full flex flex-col shrink-0 select-none border-r border-border/85 bg-surface/45 backdrop-blur-xl transition-all duration-300 ${
        isSidebarCollapsed ? 'w-20' : 'w-full md:w-80 lg:w-[30%] xl:w-[25%]'
      } ${className}`}
    >
      {isSidebarCollapsed ? (
        // Collapsed View
        <>
          <header className="h-16 border-b border-border/80 flex flex-col items-center justify-center shrink-0 bg-surface/90 w-full">
            <button
              onClick={toggleSidebarCollapsed}
              className="icon-btn h-9 w-9 cursor-pointer flex items-center justify-center hover:bg-surface-muted rounded-xl"
              title="Expand sidebar"
            >
              <ChevronRight size={18} />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto p-2 py-4 space-y-3 scrollbar-none flex flex-col items-center">
            {isConversationsLoading ? (
              <ConversationsSkeleton isCollapsed={true} />
            ) : filteredConversations.length > 0 ? (
              filteredConversations.map((conversation) => (
                <ConversationCard
                  key={conversation._id}
                  conversation={conversation}
                  isActive={conversation._id === conversationId}
                  isCollapsed={true}
                />
              ))
            ) : (
              <div className="text-text-tertiary text-[10px] text-center mt-4">Empty</div>
            )}
          </div>

          <div className="p-3 border-t border-border/60 flex flex-col items-center bg-surface/30">
            <button
              onClick={logout}
              className="icon-btn h-9 w-9 hover:text-text-danger cursor-pointer flex items-center justify-center"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </>
      ) : (
        // Expanded View
        <>
          <header className="h-16 border-b border-border/80 flex items-center justify-between px-4 shrink-0 bg-surface/90">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-brand rounded-xl flex items-center justify-center text-sm font-bold text-white shadow-card shadow-brand/15">
                MX
              </div>
              <div>
                <h1 className="text-sm font-semibold tracking-tight text-text-primary">Chats</h1>
                <p className="text-[10px] text-text-tertiary">Direct messages</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={toggleSidebarCollapsed}
                className="icon-btn h-9 w-9 cursor-pointer flex items-center justify-center hover:bg-surface-muted rounded-xl hidden md:flex"
                title="Collapse sidebar"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={logout}
                className="icon-btn h-9 w-9 hover:text-text-danger cursor-pointer flex items-center justify-center"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          </header>

          {/* Search filter box */}
          <div className="p-3 border-b border-border/60 bg-surface/30">
            <div className="relative flex items-center">
              <Search size={14} className="absolute left-3 text-text-tertiary" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-9 pr-4 py-2 bg-surface border border-border/70 rounded-xl text-xs text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 transition-all"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-none">
            {isConversationsLoading ? (
              <ConversationsSkeleton isCollapsed={false} />
            ) : filteredConversations.length > 0 ? (
              filteredConversations.map((conversation) => (
                <ConversationCard
                  key={conversation._id}
                  conversation={conversation}
                  isActive={conversation._id === conversationId}
                  isCollapsed={false}
                />
              ))
            ) : searchQuery ? (
              <div className="text-center py-10 px-4 text-xs text-text-tertiary">
                No chats match "{searchQuery}"
              </div>
            ) : (
              <div className="text-center py-12 px-4">
                <div className="w-12 h-12 bg-brand-soft text-brand rounded-xl flex items-center justify-center mx-auto mb-3 shadow-sm">
                  <MessageCircle size={22} />
                </div>
                <h2 className="text-sm font-semibold mb-1 text-text-primary">No conversations yet</h2>
                <p className="text-text-secondary text-[11px] mb-4 leading-relaxed">
                  Find friends to start chatting.
                </p>
                <button
                  onClick={() => navigate('/discover')}
                  className="btn-primary py-2 px-3 text-xs w-auto inline-flex items-center gap-1.5 mx-auto cursor-pointer"
                >
                  <Search size={13} />
                  Find Friends
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default ConversationsSidebar;
