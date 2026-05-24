import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFollowStore } from '../store/useFollowStore';
import { Search, User, Loader2, ArrowLeft, Users, X } from 'lucide-react';
import { motion } from 'framer-motion';
import UserSearchCard from '../components/follow/UserSearchCard';

const Discover = () => {
  const navigate = useNavigate();
  const { searchedUsers, isSearchingUsers, searchUsers, clearSearch, getPendingRequests } = useFollowStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    getPendingRequests();
  }, [getPendingRequests]);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (query.trim().length < 1) {
      clearSearch();
      return;
    }
    timerRef.current = setTimeout(() => {
      searchUsers(query.trim());
    }, 300);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query]);

  const handleClear = () => {
    setQuery('');
    clearSearch();
    inputRef.current?.focus();
  };

  return (
    <div className="app-page">
      <header className="app-header gap-3">
        <button onClick={() => navigate('/')} className="icon-btn h-10 w-10 shrink-0">
          <ArrowLeft size={20} />
        </button>
        <div className="relative flex-1 md:max-w-xl">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-tertiary">
            <Search size={18} />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search users by name or @username"
            className="input-field pl-10 pr-10"
          />
          {query && (
            <button onClick={handleClear} className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-tertiary hover:text-text-primary">
              <X size={16} />
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="content-wrap space-y-5">
          {query.trim().length < 1 ? (
            <>
              <section className="glass-panel overflow-hidden rounded-[28px]">
                <div className="grid gap-5 px-5 py-6 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
                  <div>
                    <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
                      <Users size={14} />
                      Discover people
                    </div>
                    <h2 className="text-2xl font-semibold text-text-primary sm:text-3xl">Find mutuals, creators, and close friends faster.</h2>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-text-secondary">
                      Search by name or username to explore profiles, send follow requests, and unlock new chats when you become mutuals.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="soft-card p-4">
                      <p className="text-xs font-medium uppercase tracking-[0.16em] text-text-tertiary">People</p>
                      <p className="mt-2 text-lg font-semibold text-text-primary">Profiles with avatars, bios, and live status.</p>
                    </div>
                    <div className="soft-card p-4">
                      <p className="text-xs font-medium uppercase tracking-[0.16em] text-text-tertiary">Connect</p>
                      <p className="mt-2 text-lg font-semibold text-text-primary">Send requests right from the result list.</p>
                    </div>
                  </div>
                </div>
              </section>

              <div className="soft-card flex flex-col items-center justify-center py-16 text-center">
                <div className="w-16 h-16 bg-brand-soft text-brand rounded-2xl flex items-center justify-center mb-4">
                  <Users size={28} />
                </div>
                <h3 className="text-xl font-semibold mb-2">Start with a name or @username</h3>
                <p className="text-text-secondary text-sm max-w-sm">
                  We will show matching people here with quick follow actions and profile previews.
                </p>
              </div>
            </>
          ) : isSearchingUsers ? (
            <div className="soft-card flex justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-brand-accent" />
            </div>
          ) : searchedUsers.length === 0 ? (
            <div className="soft-card text-center py-16 px-5">
              <div className="w-14 h-14 bg-surface-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                <User size={24} className="text-text-secondary" />
              </div>
              <p className="text-text-primary text-base font-semibold">No users found for "{query}"</p>
              <p className="text-text-tertiary text-sm mt-1">Try a full name, shorter keyword, or exact username.</p>
            </div>
          ) : (
            <>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-text-tertiary">Search results</p>
                  <h2 className="mt-1 text-xl font-semibold text-text-primary">
                    {searchedUsers.length} match{searchedUsers.length !== 1 ? 'es' : ''} for "{query}"
                  </h2>
                </div>
                <button onClick={handleClear} className="hidden text-sm font-medium text-brand hover:text-brand-light sm:inline-flex">
                  Clear
                </button>
              </div>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className="soft-card p-2 sm:p-3"
              >
                <div className="space-y-2">
                  {searchedUsers.map((user) => (
                    <UserSearchCard key={user._id} user={user} />
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Discover;
