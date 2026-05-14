import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';
import { LogOut, Search, Loader2, MessageCircle, UserPlus } from 'lucide-react';
import { motion } from 'framer-motion';
import ConversationCard from '../components/chat/ConversationCard';

const Home = () => {
  const navigate = useNavigate();
  const { authUser, logout } = useAuthStore();
  const { conversations, isConversationsLoading, getConversations, subscribeToMessages, joinConversationRooms } = useChatStore();

  useEffect(() => {
    if (authUser) {
      getConversations();
    }
  }, [authUser]);

  useEffect(() => {
    if (conversations.length > 0) {
      joinConversationRooms();
    }
  }, [conversations.length]);

  return (
    <div className="h-full flex flex-col bg-background-primary overflow-hidden">
      <header className="h-16 border-b border-gray-800 bg-background-secondary/50 backdrop-blur-md flex items-center justify-between px-4 sm:px-6 z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-brand to-brand-dark rounded-full flex items-center justify-center text-sm font-bold shadow-md shadow-brand/20">
            MX
          </div>
          <h1 className="text-xl font-semibold tracking-tight">MitraX</h1>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={logout}
            className="p-2 text-text-secondary hover:text-text-danger hover:bg-red-950/30 rounded-full transition-colors"
            title="Logout"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        {isConversationsLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 animate-spin text-brand" />
          </div>
        ) : conversations.length > 0 ? (
          <div className="max-w-lg mx-auto p-4 sm:p-6">
            {conversations.map((conversation) => (
              <ConversationCard key={conversation._id} conversation={conversation} />
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center max-w-md p-8 rounded-2xl border border-gray-800 bg-background-secondary/30 backdrop-blur-sm"
            >
              <div className="w-16 h-16 bg-brand/10 text-brand rounded-full flex items-center justify-center mx-auto mb-4">
                <MessageCircle size={28} />
              </div>
              <h2 className="text-xl font-semibold mb-2">No conversations yet</h2>
              <p className="text-text-secondary text-sm mb-6">
                Search for friends to start chatting. You need to be mutual followers to message each other.
              </p>
              <button onClick={() => navigate('/discover')} className="btn-primary w-auto inline-flex items-center gap-2">
                <Search size={18} />
                Find Friends
              </button>
            </motion.div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Home;
