import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Pin, VolumeX, ChevronDown, Clock } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';

const ConversationCard = ({ conversation, isActive, isCollapsed }) => {
  const navigate = useNavigate();
  const { otherUser, lastMessage, lastMessageAt, unreadCount, isPinned, isMuted, disappearingDuration } = conversation;
  const { pinConversation, muteConversation, setDisappearingDuration } = useChatStore();

  const [showMenu, setShowMenu] = useState(false);
  const [showDisappearingSubmenu, setShowDisappearingSubmenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!showMenu) {
      setShowDisappearingSubmenu(false);
      return;
    }
    const clickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', clickOutside);
    return () => document.removeEventListener('mousedown', clickOutside);
  }, [showMenu]);

  const formatTime = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const dMid = new Date(d);
    dMid.setHours(0, 0, 0, 0);

    const now = new Date();
    const nowMid = new Date(now);
    nowMid.setHours(0, 0, 0, 0);

    const diffDays = Math.round((nowMid - dMid) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return d.toLocaleDateString('en-US', { weekday: 'short' });
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const lastMessagePreview = () => {
    if (!lastMessage) return 'Start a conversation';
    if (lastMessage.deletedForEveryone) return 'This message was deleted';
    if (lastMessage.type === 'image') return '📷 Photo';
    if (lastMessage.type === 'video') return '🎬 Video';
    if (lastMessage.type === 'audio') return '🎵 Voice message';
    if (lastMessage.type === 'file') return '📄 Document';
    const text = lastMessage.content || '';
    return text.length > 45 ? text.slice(0, 45) + '…' : text;
  };

  return (
    <div
      onClick={() => navigate(`/chat/${conversation._id}`)}
      className={`list-row w-full flex items-center gap-3 p-3 py-2.5 text-left border-l-[3px] transition-all duration-150 cursor-pointer relative group ${
        isActive
          ? 'bg-brand-soft/40 border-brand-accent text-brand font-medium shadow-[inset_1px_0_0_rgba(16,185,129,0.1)]'
          : 'border-transparent hover:bg-surface-muted/60'
      } ${isCollapsed ? 'justify-center px-1' : ''}`}
    >
      <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-border shrink-0 bg-surface-muted">
        {otherUser?.avatarUrl ? (
          <img src={otherUser.avatarUrl} alt={otherUser.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <User size={22} className="text-text-secondary" />
          </div>
        )}
        {otherUser?.isOnline && (
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-brand-accent border-2 border-background-primary rounded-full" />
        )}
        {isCollapsed && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-brand text-white text-[9px] font-bold h-4 min-w-[16px] flex items-center justify-center rounded-full shadow-sm">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
        {isCollapsed && isPinned && (
          <span className="absolute -top-1 -left-1 bg-brand-accent text-white p-0.5 rounded-full shadow-sm">
            <Pin size={8} className="fill-white" />
          </span>
        )}
      </div>

      {!isCollapsed && (
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-text-primary truncate">
              {otherUser?.name || 'Unknown User'}
            </p>
            <span className="text-[10px] text-text-tertiary shrink-0 ml-2">{formatTime(lastMessageAt)}</span>
          </div>
          <div className="flex items-center justify-between mt-0.5 relative group/row">
            <p className={`text-xs truncate ${unreadCount > 0 ? 'text-text-primary font-medium' : 'text-text-tertiary'} pr-6`}>
              {lastMessagePreview()}
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              {disappearingDuration > 0 && <Clock size={12} className="text-amber-500 animate-pulse" title="Disappearing messages enabled" />}
              {isMuted && <VolumeX size={12} className="text-text-tertiary" />}
              {isPinned && <Pin size={12} className="text-brand-accent fill-brand-accent/20" />}
              {unreadCount > 0 && (
                <span className="bg-brand text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </div>

            {/* Hover Chevron */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(prev => !prev);
              }}
              className="absolute right-0 opacity-0 group-hover/row:opacity-100 p-0.5 rounded hover:bg-surface-muted transition-all text-text-tertiary hover:text-text-primary cursor-pointer z-10"
              title="Menu"
            >
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Floating Menu */}
      {showMenu && !isCollapsed && (
        <div
          ref={menuRef}
          className="absolute right-3 top-10 w-44 bg-surface border border-border shadow-soft rounded-xl py-1 z-30 animate-in fade-in duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          {!showDisappearingSubmenu ? (
            <>
              <button
                onClick={async (e) => {
                  e.stopPropagation();
                  setShowMenu(false);
                  await pinConversation(conversation._id);
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-surface-muted text-text-primary flex items-center gap-2 cursor-pointer font-medium"
              >
                <Pin size={13} />
                {isPinned ? 'Unpin chat' : 'Pin chat'}
              </button>
              <button
                onClick={async (e) => {
                  e.stopPropagation();
                  setShowMenu(false);
                  await muteConversation(conversation._id);
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-surface-muted text-text-primary flex items-center gap-2 cursor-pointer font-medium"
              >
                <VolumeX size={13} />
                {isMuted ? 'Unmute chat' : 'Mute chat'}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDisappearingSubmenu(true);
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-surface-muted text-text-primary flex items-center justify-between gap-2 cursor-pointer font-medium"
              >
                <div className="flex items-center gap-2">
                  <Clock size={13} />
                  <span>Disappearing msgs</span>
                </div>
                <ChevronDown size={12} className="-rotate-90 text-text-tertiary" />
              </button>
            </>
          ) : (
            <div className="flex flex-col">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDisappearingSubmenu(false);
                }}
                className="w-full text-left px-3 py-1.5 text-xs hover:bg-surface-muted text-brand font-semibold flex items-center gap-1 border-b border-border/40 cursor-pointer mb-1"
              >
                <span>← Back</span>
              </button>
              {[
                { label: 'Off', val: 0 },
                { label: '24 Hours', val: 86400 },
                { label: '7 Days', val: 604800 },
                { label: '90 Days', val: 7776000 }
              ].map(opt => (
                <button
                  key={opt.val}
                  onClick={async (e) => {
                    e.stopPropagation();
                    setShowMenu(false);
                    await setDisappearingDuration(conversation._id, opt.val);
                  }}
                  className={`w-full text-left px-4 py-2 text-xs hover:bg-surface-muted cursor-pointer flex items-center justify-between ${
                    disappearingDuration === opt.val
                      ? 'text-brand font-bold bg-brand-soft/20'
                      : 'text-text-primary font-medium'
                  }`}
                >
                  <span>{opt.label}</span>
                  {disappearingDuration === opt.val && (
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-accent" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ConversationCard;
