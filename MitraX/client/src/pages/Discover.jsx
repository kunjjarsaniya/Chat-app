import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFollowStore } from '../store/useFollowStore';
import { Search, User, Loader2, ArrowLeft, Users, X } from 'lucide-react';
import { motion } from 'framer-motion';
import UserSearchCard from '../components/follow/UserSearchCard';

const Discover = () => {
  const navigate = useNavigate();
  const { searchedUsers, isSearchingUsers, searchUsers, clearSearch } = useFollowStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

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
    <div className="h-screen flex flex-col bg-background-primary overflow-hidden">
      <header className="h-16 border-b border-gray-800 bg-background-secondary/50 backdrop-blur-md flex items-center gap-3 px-4 sm:px-6 z-10">
        <button onClick={() => navigate('/')} className="p-2 text-text-secondary hover:text-text-primary hover:bg-gray-800 rounded-full transition-colors shrink-0">
          <ArrowLeft size={20} />
        </button>
        <div className="relative flex-1 max-w-md">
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
        <div className="max-w-2xl mx-auto p-4 sm:p-6">
          {query.trim().length < 1 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 bg-brand/10 text-brand rounded-full flex items-center justify-center mb-4">
                <Users size={28} />
              </div>
              <h2 className="text-xl font-semibold mb-2">Find People</h2>
              <p className="text-text-secondary text-sm max-w-sm">
                Search for users by their name or @username to discover and connect with new people.
              </p>
            </div>
          ) : isSearchingUsers ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-brand" />
            </div>
          ) : searchedUsers.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-14 h-14 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <User size={24} className="text-text-secondary" />
              </div>
              <p className="text-text-secondary text-sm">No users found matching "{query}"</p>
              <p className="text-text-tertiary text-xs mt-1">Try a different search term</p>
            </div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
              <p className="text-xs text-text-tertiary font-medium uppercase tracking-wider px-1 mb-3">
                {searchedUsers.length} result{searchedUsers.length !== 1 ? 's' : ''}
              </p>
              {searchedUsers.map((user) => (
                <UserSearchCard key={user._id} user={user} />
              ))}
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Discover;
