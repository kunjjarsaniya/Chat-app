import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, ShieldCheck, Clock, Image as ImageIcon, Volume2, VolumeX, Search, Ban, Calendar, Eye } from 'lucide-react';
import ImageLightbox from './ImageLightbox';
import { useChatStore } from '../../store/useChatStore';
import toast from 'react-hot-toast';

const ChatInfoPanel = ({ conversation, user, messages, onClose, onSearchClick }) => {
  const { muteConversation, setDisappearingDuration } = useChatStore();
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [showAllMediaModal, setShowAllMediaModal] = useState(false);
  const [showFullBio, setShowFullBio] = useState(false);

  // Extract shared media and documents from messages
  const mediaFiles = messages.filter(m => (m.type === 'image' || m.type === 'video') && m.mediaUrl);
  const docFiles = messages.filter(m => m.type === 'file' && m.mediaUrl);

  const getDisappearingLabel = (duration) => {
    switch (duration) {
      case 86400: return '24 Hours';
      case 604800: return '7 Days';
      case 7776000: return '90 Days';
      default: return 'Off';
    }
  };

  const handleBlock = () => {
    toast.error(`Blocked ${user?.name || 'user'}. (Mock action)`);
  };

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 220 }}
      className="fixed inset-y-0 right-0 z-50 flex h-full w-full shrink-0 select-none flex-col border-l border-border/80 bg-surface shadow-2xl backdrop-blur-xl sm:w-80 lg:relative lg:inset-auto lg:w-80"
    >
      {/* Header */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-border/80 bg-surface/90 px-4">
        <h2 className="text-xs font-extrabold text-brand uppercase tracking-wider">
          Contact Info
        </h2>
        <button
          onClick={onClose}
          className="icon-btn h-9 w-9 cursor-pointer hover:bg-surface-muted rounded-xl flex items-center justify-center"
          title="Close panel"
        >
          <X size={18} />
        </button>
      </header>

      {/* Main Panel Content Scroll Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6 scrollbar-none">
        
        {/* Profile Card Section */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4">
            <div className="w-24 h-24 rounded-3xl overflow-hidden border-4 border-surface-muted shadow-lg bg-surface-muted shrink-0">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-brand-soft/20 text-brand">
                  <User size={36} />
                </div>
              )}
            </div>
            {user?.isOnline && (
              <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-brand-accent border-4 border-surface rounded-full animate-pulse" />
            )}
          </div>
          
          <h3 className="text-base font-bold text-text-primary truncate max-w-full leading-tight">
            {user?.name || 'Contact'}
          </h3>
          <p className="text-xs font-semibold text-brand mt-1">
            {user?.username ? `@${user.username}` : 'Private chat'}
          </p>
          <p className="text-[10px] text-text-tertiary uppercase font-bold tracking-wider mt-1">
            {user?.isOnline ? 'Active Now' : 'Offline'}
          </p>
        </div>

        {/* Quick Action Buttons Section */}
        <div className="flex justify-center gap-3 py-1">
          <button
            onClick={() => setShowFullBio(prev => !prev)}
            className={`p-3 rounded-2xl border transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
              showFullBio 
                ? 'bg-brand text-white border-brand shadow-sm' 
                : 'bg-surface-muted/60 border-border/70 text-text-secondary hover:text-brand hover:border-brand/40'
            }`}
            title="View Details"
          >
            <User size={16} />
          </button>
          
          <button
            onClick={() => muteConversation(conversation?._id)}
            className={`p-3 rounded-2xl border transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
              conversation?.isMuted
                ? 'bg-brand text-white border-brand shadow-sm'
                : 'bg-surface-muted/60 border-border/70 text-text-secondary hover:text-brand hover:border-brand/40'
            }`}
            title={conversation?.isMuted ? 'Unmute Notifications' : 'Mute Notifications'}
          >
            {conversation?.isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          <button
            onClick={onSearchClick}
            className="p-3 rounded-2xl bg-surface-muted/60 border border-border/70 text-text-secondary hover:text-brand hover:border-brand/40 transition-all active:scale-95 cursor-pointer flex items-center justify-center"
            title="Search Messages"
          >
            <Search size={16} />
          </button>
        </div>

        {/* Expandable Bio/Details Section */}
        {showFullBio && (
          <motion.div 
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3 bg-surface-muted/40 border border-border/60 rounded-2xl p-4 text-xs"
          >
            {user?.bio && (
              <div>
                <span className="text-[9px] font-extrabold text-brand uppercase tracking-wider block mb-1">About / Bio</span>
                <p className="text-text-secondary leading-relaxed font-medium">{user.bio}</p>
              </div>
            )}
            {user?.followersCount !== undefined && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/40 text-center font-semibold">
                <div>
                  <span className="text-xs font-bold text-text-primary block">{user.followersCount || 0}</span>
                  <span className="text-[9px] text-text-tertiary uppercase tracking-wider font-bold">Followers</span>
                </div>
                <div className="border-l border-border/50">
                  <span className="text-xs font-bold text-text-primary block">{user.followingCount || 0}</span>
                  <span className="text-[9px] text-text-tertiary uppercase tracking-wider font-bold">Following</span>
                </div>
              </div>
            )}
            {user?.createdAt && (
              <div className="flex items-center gap-2 pt-2 border-t border-border/40 text-[10px] text-text-tertiary font-semibold">
                <Calendar size={13} className="text-brand" />
                <span>Joined {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
              </div>
            )}
          </motion.div>
        )}

        {/* Shared Media Section */}
        <section className="space-y-3">
          <div 
            onClick={() => mediaFiles.length > 0 && setShowAllMediaModal(true)} 
            className={`flex items-center justify-between px-1 ${mediaFiles.length > 0 ? 'cursor-pointer hover:opacity-85' : ''}`}
            title={mediaFiles.length > 0 ? 'View all shared media' : undefined}
          >
            <h4 className="text-[10px] font-extrabold text-brand uppercase tracking-wider">Shared Media</h4>
            {mediaFiles.length > 0 && (
              <span className="text-[10px] text-text-tertiary font-bold bg-surface-muted px-2.5 py-0.5 rounded-full hover:bg-border/30 transition-colors">
                {mediaFiles.length} files
              </span>
            )}
          </div>

          {mediaFiles.length > 0 ? (
            <div className="grid grid-cols-3 gap-2 px-1">
              {mediaFiles.slice(0, 3).map((m, idx) => {
                const isThird = idx === 2;
                const hasMore = mediaFiles.length > 3;
                return (
                  <div 
                    key={m._id} 
                    className="relative aspect-square rounded-xl overflow-hidden border border-border shadow-sm hover:shadow-md hover:border-brand/45 transition-all group cursor-pointer bg-surface-muted flex items-center justify-center"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isThird && hasMore) {
                        setShowAllMediaModal(true);
                      } else {
                        setLightboxIndex(idx);
                      }
                    }}
                  >
                    <img
                      src={m.mediaUrl}
                      alt="Shared media"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {isThird && hasMore && (
                      <div className="absolute inset-0 bg-brand-dark/65 group-hover:bg-brand-dark/75 transition-colors flex flex-col items-center justify-center font-bold text-white text-[11px] uppercase tracking-wide">
                        <span>+{mediaFiles.length - 2}</span>
                        <span className="text-[8px] font-medium text-white/70">more</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-6 border border-dashed border-border/80 bg-surface-muted/20 rounded-2xl text-text-tertiary text-xs">
              <ImageIcon size={18} className="mx-auto mb-1.5 opacity-40 text-brand" />
              No shared media yet
            </div>
          )}
        </section>

        {/* Chat Context Section Card */}
        <section className="space-y-3">
          <h4 className="text-[10px] font-extrabold text-brand uppercase tracking-wider px-1">Chat Context</h4>
          
          <div className="bg-surface-muted/30 border border-border/70 rounded-2xl p-4 space-y-3.5 text-xs font-semibold">
            {/* Encryption */}
            <div className="flex items-center justify-between">
              <span className="text-text-secondary">Encryption</span>
              <div className="flex items-center gap-1 text-brand-accent">
                <span className="text-[10px] font-bold">Verified</span>
                <ShieldCheck size={14} />
              </div>
            </div>
            
            {/* Disappearing Messages */}
            <div className="flex items-center justify-between">
              <span className="text-text-secondary">Disappearing</span>
              {conversation ? (
                <select
                  value={conversation.disappearingDuration || 0}
                  onChange={(e) => setDisappearingDuration(conversation._id, parseInt(e.target.value))}
                  className="bg-transparent border-none text-right font-bold text-brand focus:outline-none focus:ring-0 p-0 text-xs cursor-pointer"
                >
                  <option value={0}>Off</option>
                  <option value={86400}>24 Hours</option>
                  <option value={604800}>7 Days</option>
                  <option value={7776000}>90 Days</option>
                </select>
              ) : (
                <span className="text-text-primary">Off</span>
              )}
            </div>

            {/* Shared Files count */}
            <div className="flex items-center justify-between">
              <span className="text-text-secondary">Shared Files</span>
              <span className="text-text-primary">{docFiles.length} total</span>
            </div>
          </div>
        </section>

        {/* Block Action Button */}
        <div className="pt-2">
          <button 
            onClick={handleBlock}
            className="w-full flex items-center justify-center gap-2 py-3 border border-border/80 hover:border-text-danger hover:bg-red-50 text-text-danger font-bold text-xs rounded-xl transition-all active:scale-[0.98] cursor-pointer"
          >
            <Ban size={14} />
            Block {user?.name || 'User'}
          </button>
        </div>

      </div>

      {lightboxIndex !== null && (
        <ImageLightbox
          mediaList={mediaFiles}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}

      <AnimatePresence>
        {showAllMediaModal && (
          <div className="modal-backdrop items-center justify-center p-4 z-[90]">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="modal-panel w-full max-w-lg max-h-[80vh] flex flex-col p-6 overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-border/60 pb-3 mb-4">
                <div>
                  <h3 className="text-sm font-extrabold text-brand uppercase tracking-wider">Shared Media Catalog</h3>
                  <p className="text-[10px] text-text-tertiary font-semibold">{mediaFiles.length} items shared in this chat</p>
                </div>
                <button
                  onClick={() => setShowAllMediaModal(false)}
                  className="p-1.5 rounded-xl hover:bg-surface-muted text-text-secondary hover:text-text-primary transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Grid layout */}
              <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-4 gap-2 scrollbar-none">
                {mediaFiles.map((m, idx) => (
                  <div
                    key={m._id}
                    className="relative aspect-square rounded-xl overflow-hidden border border-border bg-surface-muted group cursor-pointer flex items-center justify-center shadow-sm hover:shadow-md hover:border-brand/45 transition-all"
                    onClick={() => {
                      setLightboxIndex(idx);
                    }}
                  >
                    {m.type === 'video' ? (
                      <div className="w-full h-full relative">
                        <video src={m.mediaUrl} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-white backdrop-blur-sm">
                            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white text-white" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                          </span>
                        </div>
                      </div>
                    ) : (
                      <img
                        src={m.mediaUrl}
                        alt="Shared item"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default ChatInfoPanel;
