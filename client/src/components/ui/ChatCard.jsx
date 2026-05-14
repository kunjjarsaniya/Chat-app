import { useState } from 'react'
import { motion as Motion } from 'framer-motion'
import Avatar from './Avatar'
import Badge from './Badge'

const ChatCard = ({ user, isSelected, online, unreadCount, subtitle, pinned, muted, onTogglePin, onToggleMute, onClick }) => {
  const [showActions, setShowActions] = useState(false)

  return (
    <Motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25, ease: [0.34, 1.56, 0.64, 1] }}
      onClick={onClick}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      className={`relative flex cursor-pointer items-center gap-3 rounded-[20px] border px-3 py-3 transition-all duration-200 max-sm:text-sm ${
        isSelected
          ? 'border-[rgb(var(--brand-primary)/0.32)] bg-[rgb(var(--brand-primary)/0.12)] shadow-[0_18px_40px_rgb(var(--brand-primary)/0.10)]'
          : 'border-[rgb(var(--border-subtle)/0.10)] bg-[rgb(var(--surface-2)/0.46)] hover:border-[rgb(var(--brand-primary)/0.18)] hover:bg-[rgb(var(--surface-2)/0.8)]'
      }`}
    >
      <Avatar src={user.profilePic} alt={user.fullName} online={!subtitle && online ? online : undefined} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-medium text-[rgb(var(--text-primary))]">{user.fullName}</p>
          {pinned && (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="rgb(var(--text-muted))" className="shrink-0">
              <path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z" />
            </svg>
          )}
          {muted && (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--text-muted))" strokeWidth="1.5" strokeLinecap="round" className="shrink-0">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            </svg>
          )}
        </div>
        <span className={`text-xs ${online && !subtitle ? 'text-[rgb(var(--brand-primary))]' : 'text-[rgb(var(--text-muted))]'}`}>
          {subtitle || (online ? 'Online now' : 'Offline')}
        </span>
      </div>
      <Badge count={unreadCount} />
      {showActions && (
        <div className="absolute top-2 right-2 flex gap-1">
          {onToggleMute && (
            <button
              onClick={(e) => { e.stopPropagation(); onToggleMute() }}
              className="text-[rgb(var(--text-muted))] hover:text-[rgb(var(--brand-primary))]"
              title={muted ? 'Unmute' : 'Mute'}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                {muted ? <line x1="23" y1="9" x2="17" y2="15" /> : null}
                {muted ? <line x1="17" y1="9" x2="23" y2="15" /> : null}
              </svg>
            </button>
          )}
          {onTogglePin && (
            <button
              onClick={(e) => { e.stopPropagation(); onTogglePin() }}
              className="text-[rgb(var(--text-muted))] hover:text-[rgb(var(--brand-primary))]"
              title={pinned ? 'Unpin' : 'Pin'}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z" />
              </svg>
            </button>
          )}
        </div>
      )}
    </Motion.div>
  )
}

export default ChatCard