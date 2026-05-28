import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFollowStore } from '../store/useFollowStore';
import { Search, User, Loader2, ArrowLeft, Users, X, Compass, Badge, ShieldAlert, Sparkles, UserPlus } from 'lucide-react';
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
      <header className="app-header gap-3 justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="icon-btn h-9 w-9 shrink-0 cursor-pointer">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-sm font-semibold tracking-tight text-text-primary hidden sm:block">Discover</h1>
        </div>
        
        {/* Floating Search Input */}
        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-text-tertiary">
            <Search size={16} />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search users by name or @username..."
            className="w-full rounded-full border border-border/80 bg-surface/75 py-2 pl-10 pr-10 text-xs text-text-primary outline-none transition-all placeholder:text-text-tertiary focus:border-brand-accent focus:ring-4 focus:ring-brand-accent/10"
          />
          {query && (
            <button onClick={handleClear} className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-tertiary hover:text-text-primary cursor-pointer">
              <X size={14} />
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-6 scrollbar-none">
        <div className="max-w-5xl mx-auto space-y-6">
          {query.trim().length < 1 ? (
            <>
              {/* Bento Grid Layout Section */}
              <section className="grid grid-cols-12 gap-4">
                
                {/* Large Glass Bento Feature Card */}
                <div className="col-span-12 lg:col-span-8 bg-surface border border-border/80 rounded-2xl p-6 relative overflow-hidden group shadow-card">
                  <div className="absolute -top-24 -right-24 w-64 h-64 bg-brand-soft/30 rounded-full blur-[80px] group-hover:bg-brand-soft/50 transition-all duration-700"></div>
                  <div className="relative z-10 space-y-4">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-soft border border-brand-muted/20 rounded-full text-brand text-[10px] font-bold uppercase tracking-wider">
                      <Compass size={12} />
                      Discover People
                    </div>
                    <h2 className="font-display text-2xl font-bold text-brand max-w-lg leading-tight">
                      Find mutuals, creators, and close friends faster.
                    </h2>
                    <p className="text-xs text-text-secondary max-w-md leading-relaxed">
                      Search by name or username to explore profiles, send follow requests, and unlock new chats when you become mutuals.
                    </p>
                    <div className="flex gap-2.5 pt-2">
                      <button 
                        onClick={() => { setQuery('alex'); }}
                        className="bg-brand text-white px-5 py-2.5 rounded-xl font-bold text-xs active:scale-95 transition-all shadow-md shadow-brand/10 hover:bg-brand-light cursor-pointer"
                      >
                        Explore Popular
                      </button>
                      <button 
                        onClick={() => navigate('/')}
                        className="text-text-primary bg-surface-muted hover:bg-surface-muted/80 px-5 py-2.5 rounded-xl font-bold text-xs active:scale-95 transition-all cursor-pointer"
                      >
                        Back to Chats
                      </button>
                    </div>
                  </div>
                </div>

                {/* Small Bento Card 1 */}
                <div className="col-span-12 md:col-span-6 lg:col-span-4 bg-surface border border-border/80 rounded-2xl p-5 flex flex-col justify-between hover:translate-y-[-2px] transition-transform duration-300 shadow-card">
                  <div className="w-10 h-10 bg-brand-soft/60 rounded-xl flex items-center justify-center mb-4 text-brand">
                    <User size={18} />
                  </div>
                  <div>
                    <span className="text-brand font-bold text-[10px] uppercase tracking-wider block mb-1">People</span>
                    <h3 className="text-xs font-bold text-text-primary mb-1.5">Profiles with avatars, bios, and live status.</h3>
                    <p className="text-[11px] text-text-tertiary leading-relaxed">Get a glimpse into their world before reaching out.</p>
                  </div>
                </div>

                {/* Small Bento Card 2 */}
                <div className="col-span-12 md:col-span-6 lg:col-span-4 bg-surface border border-border/80 rounded-2xl p-5 flex flex-col justify-between hover:translate-y-[-2px] transition-transform duration-300 shadow-card">
                  <div className="w-10 h-10 bg-brand-soft/60 rounded-xl flex items-center justify-center mb-4 text-brand">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <span className="text-brand font-bold text-[10px] uppercase tracking-wider block mb-1">Connect</span>
                    <h3 className="text-xs font-bold text-text-primary mb-1.5">Send requests right from the result list.</h3>
                    <p className="text-[11px] text-text-tertiary leading-relaxed">Frictionless networking designed for the modern creator.</p>
                  </div>
                </div>

                {/* Large Bento Card 3: Circles Preview */}
                <div className="col-span-12 lg:col-span-8 bg-surface border border-border/80 rounded-2xl overflow-hidden flex flex-col md:flex-row items-center shadow-card group">
                  <div className="p-6 flex-1 space-y-2">
                    <span className="text-brand-accent font-bold text-[10px] uppercase tracking-wider block mb-1">Circles</span>
                    <h3 className="text-sm font-bold text-text-primary">Join collaborative interest circles</h3>
                    <p className="text-xs text-text-tertiary leading-relaxed">Connect with like-minded creators through verified interest groups.</p>
                    <div className="flex -space-x-2 pt-2 overflow-hidden">
                      <div className="w-8 h-8 rounded-full bg-brand-soft border border-surface flex items-center justify-center text-[9px] font-bold text-brand">AR</div>
                      <div className="w-8 h-8 rounded-full bg-brand border border-surface flex items-center justify-center text-[9px] font-bold text-white">KP</div>
                      <div className="w-8 h-8 rounded-full bg-brand-accent border border-surface flex items-center justify-center text-[9px] font-bold text-white">SL</div>
                      <div className="w-8 h-8 rounded-full bg-surface-muted border border-surface flex items-center justify-center text-[9px] font-bold text-text-secondary">+24k</div>
                    </div>
                  </div>
                  <div className="w-full md:w-1/3 h-36 md:h-full relative overflow-hidden bg-brand-soft/20 flex items-center justify-center min-h-[140px]">
                    <div className="absolute inset-0 bg-gradient-to-tr from-brand/10 to-brand-accent/5"></div>
                    <Users size={48} className="text-brand/20 group-hover:scale-110 transition-transform duration-500" />
                  </div>
                </div>

              </section>

              {/* Suggestions Placeholder Section */}
              <section className="bg-surface/85 border border-border/75 rounded-2xl p-6 min-h-[300px] flex flex-col items-center justify-center text-center space-y-4 relative overflow-hidden shadow-card">
                <div className="w-16 h-16 bg-brand-soft/65 rounded-2xl flex items-center justify-center mb-2">
                  <Users size={28} className="text-brand" />
                </div>
                <h3 className="text-base font-bold text-text-primary">Start with a name or @username</h3>
                <p className="text-xs text-text-secondary max-w-sm mx-auto leading-relaxed">
                  Search for colleagues, creators, or friends. We will show matching profiles here with quick follow actions and mutual status updates.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  {['kunj', 'patel', 'design_guru', 'alex'].map((term) => (
                    <button
                      key={term}
                      onClick={() => setQuery(term)}
                      className="px-3.5 py-1.5 bg-surface border border-border/80 rounded-full text-xs font-semibold text-text-secondary hover:text-brand hover:border-brand/40 transition-colors shadow-sm cursor-pointer"
                    >
                      Try "{term}"
                    </button>
                  ))}
                </div>
              </section>
            </>
          ) : isSearchingUsers ? (
            <div className="soft-card flex justify-center py-20 bg-surface/90">
              <Loader2 className="w-8 h-8 animate-spin text-brand-accent" />
            </div>
          ) : searchedUsers.length === 0 ? (
            <div className="empty-state bg-surface/90">
              <div className="w-14 h-14 bg-surface-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                <User size={24} className="text-text-secondary" />
              </div>
              <p className="text-text-primary text-base font-semibold">No users found for "{query}"</p>
              <p className="text-text-tertiary text-sm mt-1">Try a full name, shorter keyword, or exact username.</p>
            </div>
          ) : (
            <>
              <div className="flex items-end justify-between gap-3 px-1">
                <div>
                  <p className="section-kicker">Search results</p>
                  <h2 className="mt-1 text-base font-bold text-text-primary">
                    {searchedUsers.length} match{searchedUsers.length !== 1 ? 'es' : ''} for "{query}"
                  </h2>
                </div>
                <button onClick={handleClear} className="text-xs font-semibold text-brand hover:text-brand-light cursor-pointer">
                  Clear
                </button>
              </div>
              
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className="soft-card p-2 sm:p-3 bg-surface/85"
              >
                <div className="space-y-1">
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
