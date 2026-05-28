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
          className={`flex items-center gap-3 p-3 py-2.5 w-full rounded-xl border border-transparent bg-surface-muted/30 animate-pulse ${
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
      className={`flex h-full shrink-0 select-none flex-col border-r border-border/80 bg-background-primary transition-all duration-300 ${
        isSidebarCollapsed ? 'w-16' : 'w-full md:w-80 lg:w-[304px] xl:w-[320px]'
      } ${className}`}
    >
      {isSidebarCollapsed ? (
        // Collapsed View
        <>
          <header className="flex h-16 w-full shrink-0 flex-col items-center justify-center border-b border-border/70 bg-background-primary">
            <button
              onClick={toggleSidebarCollapsed}
              className="icon-btn h-9 w-9 cursor-pointer flex items-center justify-center hover:bg-surface-muted rounded-xl"
              title="Expand sidebar"
            >
              <ChevronRight size={18} />
            </button>
          </header>

          <div className="scrollbar-none flex flex-1 flex-col items-center space-y-2 overflow-y-auto p-1.5 py-3">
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

          {/* Collapsed bottom border spacer */}
          <div className="border-t border-border/40 my-1 w-2/3 mx-auto" />
        </>
      ) : (
        // Expanded View
        <>
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-border/70 bg-background-primary px-4">
            <div>
              <h1 className="text-base font-bold text-text-primary">Chats</h1>
              <p className="text-[10px] font-semibold text-text-tertiary">Direct messages</p>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={toggleSidebarCollapsed}
                className="icon-btn h-9 w-9 cursor-pointer flex items-center justify-center hover:bg-surface-muted rounded-xl hidden md:flex text-text-secondary hover:text-text-primary"
                title="Collapse sidebar"
              >
                <ChevronLeft size={18} />
              </button>
            </div>
          </header>

          {/* Search filter box */}
          <div className="border-b border-border/60 bg-background-primary p-3">
            <div className="relative flex items-center">
              <Search size={14} className="absolute left-3 text-text-tertiary animate-pulse" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full rounded-2xl border border-border/80 bg-surface/90 py-2 pl-9 pr-4 text-xs text-text-primary transition-all duration-200 placeholder:text-text-tertiary focus:border-brand-accent focus:bg-surface focus:outline-none focus:ring-4 focus:ring-brand-accent/10 focus:shadow-soft"
              />
            </div>
          </div>

          <div className="scrollbar-none flex-1 space-y-1 overflow-y-auto p-2">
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
              <div className="px-4 py-12 text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand shadow-sm">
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
