import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, User, Calendar, Image as ImageIcon, FileText, Link as LinkIcon, Info, Download, ExternalLink, Play, Volume2, VolumeX, Clock } from 'lucide-react';
import ImageLightbox from './ImageLightbox';
import { useChatStore } from '../../store/useChatStore';

const ChatInfoPanel = ({ conversation, user, messages, onClose }) => {
  const { muteConversation, setDisappearingDuration } = useChatStore();
  const [activeTab, setActiveTab] = useState('overview');
  const [lightboxMedia, setLightboxMedia] = useState(null); // { src, type }

  // Extract shared media, docs, and links from messages
  const mediaFiles = messages.filter(m => (m.type === 'image' || m.type === 'video') && m.mediaUrl);
  const docFiles = messages.filter(m => m.type === 'file' && m.mediaUrl);
  const links = messages.filter(m => {
    if (m.type !== 'text' || !m.content) return false;
    return /https?:\/\/[^\s]+/.test(m.content);
  }).map(m => {
    const urls = m.content.match(/https?:\/\/[^\s]+/g) || [];
    return {
      _id: m._id,
      url: urls[0],
      createdAt: m.createdAt,
      senderName: m.senderId?.name || 'Contact'
    };
  });

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getFileExtension = (filename) => {
    return filename ? filename.split('.').pop()?.toUpperCase() : 'FILE';
  };

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 220 }}
      className="fixed inset-y-0 right-0 z-50 lg:relative lg:inset-auto w-full sm:w-80 lg:w-[25%] xl:w-[20%] border-l border-border/80 bg-surface-glass backdrop-blur-xl h-full flex flex-col shrink-0 shadow-2xl select-none"
    >
      {/* Header */}
      <header className="h-16 border-b border-border/80 flex items-center justify-between px-4 shrink-0 bg-surface/90">
        <h2 className="text-sm font-semibold tracking-tight text-text-primary flex items-center gap-2">
          <Info size={16} className="text-brand-accent" />
          Contact Info
        </h2>
        <button
          onClick={onClose}
          className="icon-btn h-9 w-9 cursor-pointer"
          title="Close panel"
        >
          <X size={18} />
        </button>
      </header>

      {/* Profile Overview (Sticky-ish Top portion) */}
      <div className="p-4 border-b border-border/60 bg-surface/30 flex flex-col items-center text-center shrink-0">
        <div className="relative w-20 h-20 rounded-2xl overflow-hidden border border-border shadow-sm bg-surface-muted mb-3">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <User size={32} className="text-text-secondary" />
            </div>
          )}
          {user?.isOnline && (
            <span className="absolute bottom-1 right-1 w-3 h-3 bg-brand-accent border-2 border-surface rounded-full" />
          )}
        </div>
        <h3 className="text-sm font-bold text-text-primary truncate max-w-full">{user?.name || 'Contact'}</h3>
        <p className="text-xs text-text-tertiary">@{user?.username || 'username'}</p>
        {user?.isOnline ? (
          <span className="text-[10px] text-brand-accent font-semibold mt-1">Online</span>
        ) : (
          <span className="text-[10px] text-text-tertiary mt-1">Offline</span>
        )}
      </div>

      {/* Tabs Selector */}
      <div className="flex border-b border-border/40 text-xs font-semibold bg-surface/20 shrink-0">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex-1 py-3 text-center border-b-2 transition-all cursor-pointer ${
            activeTab === 'overview' ? 'border-brand text-brand bg-brand-soft/10' : 'border-transparent text-text-tertiary hover:text-text-primary'
          }`}
        >
          Details
        </button>
        <button
          onClick={() => setActiveTab('media')}
          className={`flex-1 py-3 text-center border-b-2 transition-all cursor-pointer ${
            activeTab === 'media' ? 'border-brand text-brand bg-brand-soft/10' : 'border-transparent text-text-tertiary hover:text-text-primary'
          }`}
        >
          Media ({mediaFiles.length})
        </button>
        <button
          onClick={() => setActiveTab('docs')}
          className={`flex-1 py-3 text-center border-b-2 transition-all cursor-pointer ${
            activeTab === 'docs' ? 'border-brand text-brand bg-brand-soft/10' : 'border-transparent text-text-tertiary hover:text-text-primary'
          }`}
        >
          Docs ({docFiles.length})
        </button>
        <button
          onClick={() => setActiveTab('links')}
          className={`flex-1 py-3 text-center border-b-2 transition-all cursor-pointer ${
            activeTab === 'links' ? 'border-brand text-brand bg-brand-soft/10' : 'border-transparent text-text-tertiary hover:text-text-primary'
          }`}
        >
          Links ({links.length})
        </button>
      </div>

      {/* Tab Contents */}
      <div className="flex-1 overflow-y-auto p-4 scrollbar-none">
        {activeTab === 'overview' && (
          <div className="space-y-4 text-xs">
            {user?.bio && (
              <div className="space-y-1 bg-surface-muted/30 border border-border/40 rounded-xl p-3">
                <span className="text-[10px] font-extrabold text-brand uppercase tracking-wider block">About / Bio</span>
                <p className="text-text-secondary leading-relaxed">{user.bio}</p>
              </div>
            )}

            {user?.followersCount !== undefined && (
              <div className="grid grid-cols-2 gap-2 bg-surface-muted/30 border border-border/40 rounded-xl p-3 text-center">
                <div>
                  <span className="text-sm font-bold text-text-primary block">{user.followersCount || 0}</span>
                  <span className="text-[10px] text-text-tertiary uppercase font-medium">Followers</span>
                </div>
                <div className="border-l border-border/50">
                  <span className="text-sm font-bold text-text-primary block">{user.followingCount || 0}</span>
                  <span className="text-[10px] text-text-tertiary uppercase font-medium">Following</span>
                </div>
              </div>
            )}

            {user?.createdAt && (
              <div className="flex items-center gap-2 bg-surface-muted/30 border border-border/40 rounded-xl p-3 text-text-tertiary">
                <Calendar size={14} className="text-brand" />
                <span>Member since {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
              </div>
            )}

            {conversation && (
              <div className="space-y-3 bg-surface-muted/30 border border-border/40 rounded-xl p-3">
                <span className="text-[10px] font-extrabold text-brand uppercase tracking-wider block">Chat Options</span>
                
                {/* Mute toggle */}
                <div className="flex items-center justify-between py-1 border-b border-border/20 pb-2">
                  <div className="flex items-center gap-2">
                    {conversation.isMuted ? (
                      <VolumeX size={15} className="text-text-tertiary" />
                    ) : (
                      <Volume2 size={15} className="text-brand" />
                    )}
                    <span className="text-text-secondary font-medium">Mute notifications</span>
                  </div>
                  <button
                    onClick={() => muteConversation(conversation._id)}
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
                      conversation.isMuted ? 'bg-brand' : 'bg-border'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                        conversation.isMuted ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Disappearing Messages */}
                <div className="flex flex-col gap-1.5 pt-1">
                  <div className="flex items-center gap-2">
                    <Clock size={15} className="text-brand" />
                    <span className="text-text-secondary font-medium">Disappearing messages</span>
                  </div>
                  <select
                    value={conversation.disappearingDuration || 0}
                    onChange={(e) => setDisappearingDuration(conversation._id, parseInt(e.target.value))}
                    className="w-full mt-1 bg-surface border border-border/60 rounded-lg px-2 py-1.5 text-xs text-text-primary focus:outline-none focus:border-brand-accent cursor-pointer"
                  >
                    <option value={0}>Off</option>
                    <option value={86400}>24 Hours</option>
                    <option value={604800}>7 Days</option>
                    <option value={7776000}>90 Days</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'media' && (
          mediaFiles.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {mediaFiles.map((m) => (
                <div key={m._id} className="relative aspect-square rounded-lg overflow-hidden border border-border group/media cursor-pointer bg-surface-muted">
                  {m.type === 'image' ? (
                    <img
                      src={m.mediaUrl}
                      alt=""
                      className="w-full h-full object-cover hover:scale-105 transition-transform"
                      onClick={() => setLightboxMedia({ src: m.mediaUrl, type: 'image' })}
                    />
                  ) : (
                    <div
                      onClick={() => setLightboxMedia({ src: m.mediaUrl, type: 'video' })}
                      className="w-full h-full relative flex items-center justify-center bg-black/80 hover:bg-black/90 transition-colors"
                    >
                      <Play size={18} className="text-white fill-white shrink-0" />
                      <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-black/60 text-white rounded">VIDEO</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-text-tertiary text-xs">
              <ImageIcon size={24} className="mx-auto mb-2 opacity-40 text-brand" />
              No shared media
            </div>
          )
        )}

        {activeTab === 'docs' && (
          docFiles.length > 0 ? (
            <div className="space-y-2">
              {docFiles.map((m) => {
                const ext = getFileExtension(m.content);
                return (
                  <div key={m._id} className="flex items-center gap-3 bg-surface border border-border/60 rounded-xl p-2.5 shadow-sm">
                    <div className="w-9 h-9 rounded-lg bg-brand-soft/40 flex items-center justify-center shrink-0">
                      <FileText size={16} className="text-brand" />
                    </div>
                    <div className="flex-1 min-w-0 text-xs">
                      <p className="font-medium text-text-primary truncate">{m.content || 'Document'}</p>
                      <p className="text-[10px] text-text-tertiary">{ext} • {formatDate(m.createdAt)}</p>
                    </div>
                    <a
                      href={m.mediaUrl}
                      download={m.content || 'file'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 hover:bg-surface-muted text-text-secondary hover:text-text-primary rounded-lg transition-colors cursor-pointer shrink-0"
                      title="Download file"
                    >
                      <Download size={14} />
                    </a>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10 text-text-tertiary text-xs">
              <FileText size={24} className="mx-auto mb-2 opacity-40 text-brand" />
              No shared documents
            </div>
          )
        )}

        {activeTab === 'links' && (
          links.length > 0 ? (
            <div className="space-y-2">
              {links.map((link) => (
                <div key={link._id} className="flex items-center gap-3 bg-surface border border-border/60 rounded-xl p-2.5 shadow-sm">
                  <div className="w-9 h-9 rounded-lg bg-brand-soft/40 flex items-center justify-center shrink-0">
                    <LinkIcon size={16} className="text-brand" />
                  </div>
                  <div className="flex-1 min-w-0 text-xs">
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-brand hover:underline truncate block"
                    >
                      {link.url}
                    </a>
                    <p className="text-[10px] text-text-tertiary">Shared by {link.senderName} on {formatDate(link.createdAt)}</p>
                  </div>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 hover:bg-surface-muted text-text-secondary hover:text-text-primary rounded-lg transition-colors cursor-pointer shrink-0"
                    title="Open link"
                  >
                    <ExternalLink size={14} />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-text-tertiary text-xs">
              <LinkIcon size={24} className="mx-auto mb-2 opacity-40 text-brand" />
              No shared links
            </div>
          )
        )}
      </div>

      {lightboxMedia && (
        <ImageLightbox
          src={lightboxMedia.src}
          alt="Media preview"
          type={lightboxMedia.type}
          onClose={() => setLightboxMedia(null)}
        />
      )}
    </motion.div>
  );
};

export default ChatInfoPanel;
