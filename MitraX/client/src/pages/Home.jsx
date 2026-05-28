import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChatStore } from '../store/useChatStore';
import { useAuthStore } from '../store/useAuthStore';
import { MessageSquare, Search, Bell, User, Plus, Database, Calendar, ChevronRight, ArrowRight, Compass } from 'lucide-react';
import { motion } from 'framer-motion';
import ConversationCard from '../components/chat/ConversationCard';
import ConversationsSidebar from '../components/chat/ConversationsSidebar';
import { axiosInstance } from '../lib/axios';

const Home = () => {
  const navigate = useNavigate();
  const { authUser } = useAuthStore();
  const { conversations, isConversationsLoading, getConversations } = useChatStore();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // all, unread, groups
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  useEffect(() => {
    getConversations();
    
    // Fetch unread count for header badge
    const fetchUnread = async () => {
      try {
        const res = await axiosInstance.get('/notifications/unread-count');
        setUnreadNotifs(res.data.count);
      } catch {
        // Ignore unread badge failures
      }
    };
    fetchUnread();
  }, [getConversations]);

  // Filter conversations
  const filteredConversations = conversations.filter((c) => {
    const otherUserName = c.otherUser?.name || '';
    const otherUserUsername = c.otherUser?.username || '';
    const matchesSearch = 
      otherUserName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      otherUserUsername.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;

    if (activeFilter === 'unread') {
      return c.unreadCount > 0;
    }
    if (activeFilter === 'groups') {
      return c.isGroup === true; // Handle potential group chats in future
    }
    return true;
  });

  return (
    <div className="flex h-full w-full overflow-hidden bg-background-primary">
      {/* Mobile View: Render only ConversationsSidebar taking full width */}
      <ConversationsSidebar className="w-full h-full md:hidden" />

      {/* Desktop Dashboard View */}
      <div className="hidden md:flex flex-col flex-1 h-full overflow-hidden">
        {/* Top App Bar Header */}
        <header className="z-10 flex h-16 shrink-0 items-center justify-between border-b border-border/75 bg-surface-glass px-6 backdrop-blur-xl">
          {/* Floating Search Input */}
          <div className="flex-1 max-w-md">
            <div className="relative flex items-center group">
              <Search size={16} className="absolute left-3 text-text-tertiary group-focus-within:text-brand transition-colors" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations by name..."
                className="w-full rounded-full border border-border/80 bg-surface/75 py-2.5 pl-10 pr-4 text-xs text-text-primary outline-none transition-all placeholder:text-text-tertiary focus:border-brand-accent focus:ring-4 focus:ring-brand-accent/10"
              />
            </div>
          </div>

          {/* Header Action Buttons */}
          <div className="flex items-center gap-3 ml-6">
            <button 
              onClick={() => navigate('/notifications')}
              className="relative p-2.5 rounded-xl hover:bg-surface-muted text-text-secondary hover:text-text-primary transition-all cursor-pointer"
              title="Notifications"
            >
              <Bell size={18} />
              {unreadNotifs > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-text-danger px-1 text-[9px] font-bold text-white">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              )}
            </button>
            <button 
              onClick={() => navigate('/profile')}
              className="p-2.5 rounded-xl hover:bg-surface-muted text-text-secondary hover:text-text-primary transition-all cursor-pointer"
              title="Profile"
            >
              <User size={18} />
            </button>
            <div className="h-6 w-px bg-border/60 mx-1" />
            <button 
              onClick={() => navigate('/discover')}
              className="btn-primary py-2 px-4 text-xs w-auto inline-flex items-center gap-1.5 shadow-sm shadow-brand/10 hover:bg-brand-light cursor-pointer active:scale-95 font-semibold"
            >
              <Plus size={14} />
              Direct message
            </button>
          </div>
        </header>

        {/* Dashboard Content Area */}
        <main className="flex-1 overflow-y-auto p-6 scrollbar-none">
          <div className="max-w-5xl mx-auto space-y-6">
            
            {/* Smart Circles Section */}
            <section className="space-y-3">
              <div className="flex justify-between items-end px-1">
                <div>
                  <h2 className="text-base font-bold text-brand font-display">Smart Circles</h2>
                  <p className="text-xs text-text-tertiary">Your frequent collaboration hubs</p>
                </div>
                <button 
                  onClick={() => navigate('/discover')}
                  className="text-brand hover:text-brand-light font-semibold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                >
                  View All <ArrowRight size={12} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Circle Card 1 */}
                <div className="group relative p-4 bg-surface rounded-2xl border border-border/80 hover:border-brand-accent/50 transition-all duration-300 overflow-hidden cursor-pointer shadow-card">
                  <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <MessageSquare size={64} className="text-brand" />
                  </div>
                  <div className="flex items-center gap-3.5 mb-4">
                    <div className="p-0.5 rounded-full bg-gradient-to-tr from-brand-accent to-brand shadow-sm">
                      <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center font-bold text-xs text-brand border border-white">
                        DO
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-text-primary">Design Ops</h3>
                      <p className="text-[10px] font-medium text-brand">4 active now</p>
                    </div>
                  </div>
                  <div className="flex -space-x-1.5 overflow-hidden">
                    <div className="w-6 h-6 rounded-full bg-brand-soft border border-surface flex items-center justify-center text-[8px] font-bold text-brand">AJ</div>
                    <div className="w-6 h-6 rounded-full bg-brand border border-surface flex items-center justify-center text-[8px] font-bold text-white">KL</div>
                    <div className="w-6 h-6 rounded-full bg-brand-accent border border-surface flex items-center justify-center text-[8px] font-bold text-white">SP</div>
                    <div className="w-6 h-6 rounded-full bg-surface-muted border border-surface flex items-center justify-center text-[8px] font-bold text-text-secondary">+12</div>
                  </div>
                </div>

                {/* Circle Card 2 */}
                <div className="group relative p-4 bg-surface rounded-2xl border border-border/80 hover:border-brand-accent/50 transition-all duration-300 overflow-hidden cursor-pointer shadow-card">
                  <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Compass size={64} className="text-brand" />
                  </div>
                  <div className="flex items-center gap-3.5 mb-4">
                    <div className="p-0.5 rounded-full bg-gradient-to-tr from-brand-accent to-brand shadow-sm">
                      <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center font-bold text-xs text-brand border border-white">
                        ENG
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-text-primary">Engineering</h3>
                      <p className="text-[10px] font-medium text-brand">2 active now</p>
                    </div>
                  </div>
                  <div className="flex -space-x-1.5 overflow-hidden">
                    <div className="w-6 h-6 rounded-full bg-brand border border-surface flex items-center justify-center text-[8px] font-bold text-white">SL</div>
                    <div className="w-6 h-6 rounded-full bg-brand-soft border border-surface flex items-center justify-center text-[8px] font-bold text-brand">TR</div>
                    <div className="w-6 h-6 rounded-full bg-surface-muted border border-surface flex items-center justify-center text-[8px] font-bold text-text-secondary">+8</div>
                  </div>
                </div>

                {/* Circle Card 3 */}
                <div className="group relative p-4 bg-surface rounded-2xl border border-border/80 hover:border-brand-accent/50 transition-all duration-300 overflow-hidden cursor-pointer shadow-card">
                  <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Plus size={64} className="text-brand" />
                  </div>
                  <div className="flex items-center gap-3.5 mb-4">
                    <div className="p-0.5 rounded-full bg-gradient-to-tr from-brand-accent to-brand shadow-sm">
                      <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center font-bold text-xs text-brand border border-white">
                        LS
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-text-primary">Launch Squad</h3>
                      <p className="text-[10px] font-medium text-brand">All online</p>
                    </div>
                  </div>
                  <div className="flex -space-x-1.5 overflow-hidden">
                    <div className="w-6 h-6 rounded-full bg-brand-accent border border-surface flex items-center justify-center text-[8px] font-bold text-white">AR</div>
                    <div className="w-6 h-6 rounded-full bg-brand border border-surface flex items-center justify-center text-[8px] font-bold text-white">KP</div>
                    <div className="w-6 h-6 rounded-full bg-surface-muted border border-surface flex items-center justify-center text-[8px] font-bold text-text-secondary">+2</div>
                  </div>
                </div>

                {/* New Circle Card */}
                <div 
                  onClick={() => navigate('/discover')}
                  className="border-2 border-dashed border-border hover:border-brand/45 rounded-2xl flex flex-col items-center justify-center p-4 text-text-secondary hover:text-brand hover:bg-surface/50 transition-all cursor-pointer shadow-sm min-h-[110px]"
                >
                  <Plus size={22} className="mb-1 text-text-tertiary" />
                  <p className="text-xs font-bold">New Circle</p>
                </div>
              </div>
            </section>

            {/* Main Layout Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Conversations Left Panel */}
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-surface border border-border/80 rounded-2xl p-5 shadow-card min-h-[400px] flex flex-col">
                  {/* Card Header & Filter Pills */}
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-sm font-extrabold text-brand uppercase tracking-wider">Conversations</h3>
                    <div className="flex gap-1.5">
                      {[
                        { id: 'all', label: 'All' },
                        { id: 'unread', label: 'Unread' },
                        { id: 'groups', label: 'Groups' }
                      ].map(pill => (
                        <button
                          key={pill.id}
                          onClick={() => setActiveFilter(pill.id)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                            activeFilter === pill.id
                              ? 'bg-brand text-white shadow-sm'
                              : 'text-text-secondary hover:bg-surface-muted/65 hover:text-text-primary'
                          }`}
                        >
                          {pill.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* List Content */}
                  <div className="flex-1 space-y-1">
                    {isConversationsLoading ? (
                      <div className="space-y-2 py-4 animate-pulse">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="h-14 bg-surface-muted/30 border border-transparent rounded-xl" />
                        ))}
                      </div>
                    ) : filteredConversations.length > 0 ? (
                      filteredConversations.map((c) => (
                        <ConversationCard
                          key={c._id}
                          conversation={c}
                          isActive={false}
                          isCollapsed={false}
                        />
                      ))
                    ) : (
                      <div className="flex flex-col items-center justify-center flex-1 py-14 text-center">
                        <div className="w-12 h-12 bg-brand-soft/40 rounded-xl flex items-center justify-center text-brand mb-3">
                          <MessageSquare size={20} />
                        </div>
                        <h4 className="text-sm font-semibold text-text-primary">No chats found</h4>
                        <p className="text-xs text-text-tertiary mt-1 max-w-xs">
                          {searchQuery ? 'No conversations match your search filter.' : 'Find friends in Discover to start a chat.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Columns Widgets */}
              <div className="space-y-6">
                
                {/* Storage Usage Widget */}
                <div className="bg-surface border border-border/80 rounded-2xl p-5 shadow-card relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Database size={32} className="text-brand" />
                  </div>
                  <h3 className="text-xs font-extrabold text-brand uppercase tracking-wider mb-5 flex items-center gap-1.5">
                    <Database size={13} />
                    Storage Usage
                  </h3>
                  <div className="mb-4">
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-lg font-bold text-text-primary">85.4 <span className="text-xs font-medium text-text-tertiary">GB</span></span>
                      <span className="text-[10px] font-bold text-brand-accent">85% Used</span>
                    </div>
                    <div className="h-2 w-full bg-surface-muted rounded-full overflow-hidden">
                      <div className="h-full bg-brand rounded-full" style={{ width: '85%' }}></div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 bg-surface-muted/30 border border-border/20 rounded-xl">
                      <p className="text-[9px] uppercase font-bold text-text-tertiary">Messages</p>
                      <p className="font-bold text-text-primary mt-0.5">42.1 GB</p>
                    </div>
                    <div className="p-2.5 bg-surface-muted/30 border border-border/20 rounded-xl">
                      <p className="text-[9px] uppercase font-bold text-text-tertiary">Files</p>
                      <p className="font-bold text-text-primary mt-0.5">43.3 GB</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => toast.success('You are on the free development plan.')}
                    className="w-full mt-5 py-2.5 bg-brand hover:bg-brand-light text-white rounded-xl font-bold text-xs shadow-sm transition-transform active:scale-[0.98] cursor-pointer"
                  >
                    Upgrade Plan
                  </button>
                </div>

                {/* Upcoming Events Widget */}
                <div className="bg-surface border border-border/80 rounded-2xl p-5 shadow-card">
                  <h3 className="text-xs font-extrabold text-brand uppercase tracking-wider mb-5 flex items-center gap-1.5">
                    <Calendar size={13} />
                    Upcoming Syncs
                  </h3>
                  <div className="space-y-4 text-xs">
                    <div 
                      onClick={() => navigate('/events')}
                      className="flex gap-3.5 items-start p-1.5 rounded-lg hover:bg-surface-muted/50 transition-colors cursor-pointer"
                    >
                      <div className="bg-brand-soft/70 text-brand w-9 h-9 rounded-xl flex flex-col items-center justify-center shrink-0 border border-brand/5">
                        <span className="text-[8px] font-extrabold uppercase leading-none">Oct</span>
                        <span className="font-bold leading-none mt-0.5">28</span>
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-text-primary leading-tight">Product Sync</h4>
                        <p className="text-[10px] text-text-tertiary mt-1">10:00 AM • Zoom Video</p>
                      </div>
                    </div>

                    <div 
                      onClick={() => navigate('/events')}
                      className="flex gap-3.5 items-start p-1.5 rounded-lg hover:bg-surface-muted/50 transition-colors cursor-pointer"
                    >
                      <div className="bg-brand-soft/70 text-brand w-9 h-9 rounded-xl flex flex-col items-center justify-center shrink-0 border border-brand/5">
                        <span className="text-[8px] font-extrabold uppercase leading-none">Nov</span>
                        <span className="font-bold leading-none mt-0.5">02</span>
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-text-primary leading-tight">Design Critique</h4>
                        <p className="text-[10px] text-text-tertiary mt-1">02:30 PM • Circle Hub</p>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

            </div>

          </div>
        </main>

        {/* FAB for quick message access */}
        <button 
          onClick={() => navigate('/discover')}
          className="fixed bottom-6 right-6 w-14 h-14 bg-brand hover:bg-brand-light text-white rounded-2xl shadow-xl shadow-brand/20 flex items-center justify-center z-40 cursor-pointer active:scale-95 transition-all group"
          title="Direct message"
        >
          <Plus size={24} className="group-hover:rotate-90 transition-transform duration-200" />
        </button>

      </div>
    </div>
  );
};

export default Home;
