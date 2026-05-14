import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from 'lucide-react';

const ConversationCard = ({ conversation }) => {
  const navigate = useNavigate();
  const { otherUser, lastMessage, lastMessageAt, unreadCount } = conversation;

  const formatTime = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const now = new Date();
    const diff = now - d;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }
    if (days === 1) return 'Yesterday';
    if (days < 7) return d.toLocaleDateString('en-US', { weekday: 'short' });
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const lastMessagePreview = () => {
    if (!lastMessage) return 'Start a conversation';
    const text = lastMessage.content || (lastMessage.type !== 'text' ? lastMessage.type : '');
    return text.length > 40 ? text.slice(0, 40) + '...' : text;
  };

  return (
    <button
      onClick={() => navigate(`/chat/${conversation._id}`)}
      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-background-secondary/20 transition-colors text-left"
    >
      <div className="relative w-12 h-12 rounded-full overflow-hidden border border-gray-700 shrink-0 bg-gray-800">
        {otherUser?.avatarUrl ? (
          <img src={otherUser.avatarUrl} alt={otherUser.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <User size={22} className="text-text-secondary" />
          </div>
        )}
        {otherUser?.isOnline && (
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-background-primary rounded-full" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-text-primary truncate">
            {otherUser?.name || 'Unknown User'}
          </p>
          <span className="text-[10px] text-text-tertiary shrink-0 ml-2">{formatTime(lastMessageAt)}</span>
        </div>
        <div className="flex items-center justify-between mt-0.5">
          <p className={`text-xs truncate ${unreadCount > 0 ? 'text-text-primary font-medium' : 'text-text-tertiary'}`}>
            {lastMessagePreview()}
          </p>
          {unreadCount > 0 && (
            <span className="ml-2 bg-brand-accent text-brand-dark text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center shrink-0">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
};

export default ConversationCard;
