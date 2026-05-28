import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Pin, VolumeX, ChevronDown, Clock, Check, CheckCheck } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';
import { useAuthStore } from '../../store/useAuthStore';

const ConversationCard = ({ conversation, isActive, isCollapsed }) => {
  const navigate = useNavigate();
  const { otherUser, lastMessage, lastMessageAt, unreadCount, isPinned, isMuted, disappearingDuration } = conversation;
  const { pinConversation, muteConversation, setDisappearingDuration } = useChatStore();
  const currentUserId = useAuthStore((s) => s.authUser?._id);

  const [showMenu, setShowMenu] = useState(false);
  const [showDisappearingSubmenu, setShowDisappearingSubmenu] = useState(false);
  const menuRef = useRef(null);

  const statusIcon = () => {
    if (!lastMessage || lastMessage.deletedForEveryone) return null;
    const senderId = lastMessage.senderId?._id || lastMessage.senderId;
    if (senderId !== currentUserId) return null;

    const isRead = (lastMessage.readBy || []).length > 0;
    const isDelivered = (lastMessage.deliveredTo || []).length > 0;

    if (isRead) {
      return <CheckCheck size={14} className="text-brand-accent inline shrink-0" />;
    }
    if (isDelivered) {
      return <CheckCheck size={14} className="text-text-tertiary inline shrink-0" />;
    }
    return <Check size={14} className="text-text-tertiary inline shrink-0" />;
  };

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
      className={`group relative flex w-full cursor-pointer items-center transition-all duration-150 ${
        isActive
          ? 'bg-brand-soft/45 font-medium text-brand'
          : 'hover:bg-surface-muted/55'
      } ${isCollapsed ? 'justify-center p-2' : 'p-3 py-2.5 gap-3 text-left'}`}
    >
      {isActive && (
        <div className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-brand-accent" />
      )}
      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-muted">
        {otherUser?.avatarUrl ? (
          <img src={otherUser.avatarUrl} alt={otherUser.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <User size={18} className="text-text-secondary" />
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
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-semibold text-text-primary">
              {otherUser?.name || 'Unknown User'}
            </p>
            <span className="text-[10px] text-text-tertiary shrink-0 ml-2">{formatTime(lastMessageAt)}</span>
          </div>
          <div className="flex items-center justify-between mt-0.5 relative group/row">
            <div className={`flex items-center gap-1 truncate pr-6 text-[11px] ${unreadCount > 0 ? 'font-medium text-text-primary' : 'text-text-tertiary'}`}>
              {statusIcon()}
              <span className="truncate">{lastMessagePreview()}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {disappearingDuration > 0 && <Clock size={12} className="text-amber-500 animate-pulse" title="Disappearing messages enabled" />}
              {isMuted && <VolumeX size={12} className="text-text-tertiary" />}
              {isPinned && <Pin size={12} className="text-brand-accent fill-brand-accent/20" />}
              {unreadCount > 0 && (
                <span className="min-w-[18px] rounded-full bg-brand px-1.5 py-0.5 text-center text-[10px] font-bold text-white">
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
          className="menu-panel absolute right-3 top-10 z-30 w-44 animate-in fade-in duration-100"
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
