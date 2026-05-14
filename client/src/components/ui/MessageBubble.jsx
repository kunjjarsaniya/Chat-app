import { useState } from 'react'
import { formatMessageTime } from '../../lib/utils'

const highlightMentions = (text) => {
    if (!text) return text;
    return text.split(/(@\w+)/g).map((part, i) => {
        if (part.startsWith('@')) {
            return (
                <span key={i} className="font-semibold text-[rgb(var(--brand-primary))]">{part}</span>
            );
        }
        return part;
    });
};

const formatDuration = (s) => {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏']

const MessageBubble = ({ message, isCurrentUser, senderPic, onImageClick, onEdit, onDelete, onReply, showSender, onReact, authUserId, onForward }) => {
  const [showActions, setShowActions] = useState(false)
  const [showReactions, setShowReactions] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(message.text || '')

  const handleEdit = () => {
    setShowActions(false)
    setIsEditing(true)
    setEditText(message.text || '')
  }

  const handleSaveEdit = async () => {
    if (editText.trim() && editText !== message.text) {
      await onEdit?.(message._id, editText.trim())
    }
    setIsEditing(false)
  }

  const handleDelete = () => {
    setShowActions(false)
    onDelete?.(message._id)
  }

  const handleReply = () => {
    setShowActions(false)
    onReply?.(message)
  }

  const isEditingOrCallLogOrDeleted = message.callLog || message.deleted

  const userReacted = (emoji) => {
    if (!authUserId) return false
    return message.reactions?.some((r) => r.emoji === emoji && (r.userId?._id === authUserId || r.userId === authUserId))
  }

  const groupedReactions = (message.reactions || []).reduce((acc, r) => {
    const existing = acc.find((a) => a.emoji === r.emoji)
    if (existing) existing.count++
    else acc.push({ emoji: r.emoji, count: 1 })
    return acc
  }, [])

  if (message.callLog) {
    const isMissed = message.callLog.type === 'missed'
    const isDeclined = message.callLog.type === 'declined'
    const icon = message.callLog.callType === 'video' ? (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="23 7 16 12 23 17 23 7" />
        <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
      </svg>
    ) : (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 01-2.18 2 19.8 19.8 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.8 12.8 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.8 12.8 0 002.81.7A2 2 0 0122 16.92z" />
      </svg>
    )

    return (
      <div className="flex justify-center my-2">
        <div className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs ${
          isMissed
            ? 'bg-[rgb(var(--danger)/0.1)] text-[rgb(var(--danger))]'
            : isDeclined
            ? 'bg-[rgb(var(--text-muted)/0.1)] text-[rgb(var(--text-muted))]'
            : isCurrentUser
            ? 'bg-[rgb(var(--brand-primary)/0.1)] text-[rgb(var(--brand-primary))]'
            : 'bg-[rgb(var(--brand-primary)/0.1)] text-[rgb(var(--brand-primary))]'
        }`}>
          {icon}
          <span>
            {isCurrentUser && isMissed && `Missed ${message.callLog.callType} call`}
            {isCurrentUser && isDeclined && `${message.callLog.callType === 'audio' ? 'Audio' : 'Video'} call declined`}
            {!isCurrentUser && isMissed && `Missed ${message.callLog.callType} call`}
            {!isCurrentUser && !isMissed && !isDeclined && `${message.callLog.callType === 'audio' ? 'Audio' : 'Video'} call`}
            {isCurrentUser && !isMissed && !isDeclined && message.callLog.duration > 0 && ` · ${formatDuration(message.callLog.duration)}`}
          </span>
        </div>
      </div>
    )
  }

  if (message.deleted) {
    return (
      <div className={`flex items-end gap-2 ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
        <div className="max-w-[76%] 3xl:max-w-[70%] 4xl:max-w-[65%]">
          <div className="chat-bubble chat-bubble--received opacity-50">
            <p className="italic text-[rgb(var(--text-muted))] text-sm">This message was deleted</p>
          </div>
        </div>
      </div>
    )
  }

  const quoteContent = message.replyTo
    ? message.replyTo.text
      ? message.replyTo.text.substring(0, 80) + (message.replyTo.text.length > 80 ? '...' : '')
      : message.replyTo.image
      ? 'Photo'
      : message.replyTo.audio
      ? 'Audio'
      : message.replyTo.file
      ? message.replyTo.fileName || 'Document'
      : message.replyTo.location
      ? '📍 Location'
      : 'Message'
    : null

  return (
    <div
      className={`message-pop relative flex items-end gap-2 ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => { setShowActions(false); setShowReactions(false) }}
    >
      <div className={`flex-shrink-0 ${isCurrentUser ? 'order-2' : 'order-1'}`}>
        <img src={senderPic} alt="" className="h-8 w-8 rounded-full object-cover" />
      </div>

      <div className={`max-w-[76%] 3xl:max-w-[70%] 4xl:max-w-[65%] ${isCurrentUser ? 'order-1 items-end' : 'order-2 items-start'}`}>
        <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'}`}>
          {showSender && !isCurrentUser && (
            <p className="mb-[2px] ml-1 text-[11px] font-semibold text-[rgb(var(--brand-primary))] leading-none">
              {message.senderId?.fullName || 'Unknown'}
            </p>
          )}
          {message.replyTo && (
            <div
              onClick={() => {}}
              className={`mb-[2px] max-w-full overflow-hidden rounded-t-[20px] px-4 py-2 text-xs cursor-pointer border-l-2 ${
                isCurrentUser
                  ? 'bg-[rgb(var(--brand-primary)/0.08)] border-[rgb(var(--brand-primary))] rounded-br-[4px]'
                  : 'bg-[rgb(var(--surface-3)/0.5)] border-[rgb(var(--text-muted))] rounded-bl-[4px]'
              }`}
            >
              <p className="font-semibold text-[rgb(var(--brand-primary))] truncate">
                {message.replyTo.senderId?.fullName || message.replyTo.senderId?.toString().substring(0, 8) || 'Unknown'}
              </p>
              <p className="truncate text-[rgb(var(--text-muted))]">{quoteContent}</p>
            </div>
          )}
          {message.image ? (
            <div
              onClick={() => onImageClick?.(message.image)}
              className={`overflow-hidden rounded-[20px] border border-[rgb(var(--border-subtle)/0.12)] bg-[rgb(var(--surface-2)/0.5)] p-1 shadow-[0_14px_30px_rgb(var(--shadow-color)/0.10)] cursor-pointer transition-transform duration-200 hover:scale-[1.02] ${message.replyTo ? 'rounded-tr-[4px]' : ''}`}
            >
              <img src={message.image} alt="" className="max-h-[280px] max-w-[230px] rounded-[16px] object-cover sm:max-w-[260px] 3xl:max-w-[320px] 3xl:max-h-[360px] 4xl:max-w-[400px] 4xl:max-h-[440px]" />
            </div>
          ) : message.audio ? (
            <div className={`chat-bubble ${isCurrentUser ? 'chat-bubble--sent' : 'chat-bubble--received'} min-w-[200px] ${message.replyTo ? 'rounded-tr-[4px]' : ''}`}>
              <audio src={message.audio} controls className="h-10 w-full" />
            </div>
          ) : message.file ? (
            <div className={`chat-bubble ${isCurrentUser ? 'chat-bubble--sent' : 'chat-bubble--received'} ${message.replyTo ? 'rounded-tr-[4px]' : ''}`}>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[rgb(var(--surface-2)/0.5)]">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{message.fileName || 'Document'}</p>
                  {message.fileSize && (
                    <p className="text-[10px] opacity-70">
                      {(message.fileSize / 1024).toFixed(1)} KB
                    </p>
                  )}
                </div>
                <a
                  href={message.file}
                  download={message.fileName || 'document'}
                  onClick={(e) => e.stopPropagation()}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgb(var(--surface-2)/0.5)] hover:bg-[rgb(var(--surface-2))] transition-colors"
                  title="Download"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                </a>
              </div>
            </div>
          ) : message.location ? (
            <div className={`chat-bubble ${isCurrentUser ? 'chat-bubble--sent' : 'chat-bubble--received'} ${message.replyTo ? 'rounded-tr-[4px]' : ''}`}>
              <a
                href={`https://www.google.com/maps?q=${message.location.lat},${message.location.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 no-underline text-inherit hover:opacity-80 transition-opacity"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[rgb(var(--surface-2)/0.5)]">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">📍 Location</p>
                  {message.location.address && (
                    <p className="text-[10px] opacity-70 truncate">{message.location.address}</p>
                  )}
                </div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-50">
                  <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
            </div>
          ) : isEditing ? (
            <div className="flex flex-col gap-2">
              <input
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSaveEdit(); if (e.key === 'Escape') setIsEditing(false) }}
                className="ui-input !min-h-10 !rounded-[14px]"
                autoFocus
              />
              <div className="flex gap-2 justify-end">
                <button onClick={() => setIsEditing(false)} className="text-xs text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text-primary))]">Cancel</button>
                <button onClick={handleSaveEdit} className="text-xs text-[rgb(var(--brand-primary))] font-semibold hover:underline">Save</button>
              </div>
            </div>
          ) : (
            <div className={`relative group/chat chat-bubble ${isCurrentUser ? 'chat-bubble--sent' : 'chat-bubble--received'} ${message.replyTo ? 'rounded-tr-[4px]' : ''}`}>
              {message.forwarded && <p className="text-[10px] font-semibold text-[rgb(var(--text-muted))] mb-0.5">Forwarded</p>}
              <p className="break-words">{highlightMentions(message.text)}</p>
              {message.edited && <span className="ml-1 text-[10px] opacity-60">(edited)</span>}
            </div>
          )}
        </div>

        {/* Reactions display */}
        {groupedReactions.length > 0 && (
          <div className={`flex flex-wrap gap-1 mt-1 ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
            {groupedReactions.map(({ emoji, count }) => (
              <button
                key={emoji}
                onClick={() => onReact?.(message._id, emoji)}
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs border ${
                  userReacted(emoji)
                    ? 'bg-[rgb(var(--brand-primary)/0.1)] border-[rgb(var(--brand-primary)/0.3)]'
                    : 'bg-[rgb(var(--surface-2)/0.6)] border-[rgb(var(--border-subtle)/0.15)]'
                }`}
              >
                <span>{emoji}</span>
                {count > 1 && <span className="text-[10px] text-[rgb(var(--text-muted))]">{count}</span>}
              </button>
            ))}
          </div>
        )}

        <div className={`relative mt-1 flex items-center gap-1 ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
          {/* Reaction quick bar */}
          {showActions && !isEditing && !isEditingOrCallLogOrDeleted && (
            <div className="flex items-center gap-0.5 pop-in mr-1">
              <button
                onClick={() => setShowReactions(!showReactions)}
                className="text-sm text-[rgb(var(--text-muted))] hover:text-[rgb(var(--brand-primary))] transition-colors"
                title="React"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2" /><line x1="9" y1="9" x2="9.01" y2="9" /><line x1="15" y1="9" x2="15.01" y2="9" />
                </svg>
              </button>
              {!isCurrentUser && (
                <button onClick={handleReply} className="text-[10px] text-[rgb(var(--text-muted))] hover:text-[rgb(var(--brand-primary))] transition-colors">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 17 4 12 9 7" />
                    <path d="M20 18v-2a4 4 0 00-4-4H4" />
                  </svg>
                </button>
              )}
              {isCurrentUser && (
                <button onClick={handleEdit} className="text-[10px] text-[rgb(var(--text-muted))] hover:text-[rgb(var(--brand-primary))] transition-colors">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
              )}
              {isCurrentUser && (
                <button onClick={handleDelete} className="text-[10px] text-[rgb(var(--text-muted))] hover:text-[rgb(var(--danger))] transition-colors">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                  </svg>
                </button>
              )}
              <button onClick={() => onForward?.(message)} className="text-[10px] text-[rgb(var(--text-muted))] hover:text-[rgb(var(--brand-primary))] transition-colors" title="Forward">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </div>
          )}
          <span className="text-[10px] text-[rgb(var(--text-muted))]">{formatMessageTime(message.createdAt)}</span>
          {isCurrentUser && (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={message.seen ? 'text-[rgb(var(--brand-primary))]' : 'text-[rgb(var(--text-muted))]'}>
              <path d="M3 7.5L5.5 10L11 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
      </div>

      {/* Reaction picker popover */}
      {showReactions && (
        <div className={`absolute ${isCurrentUser ? 'right-0' : 'left-0'} bottom-full mb-2 z-30 flex gap-1 rounded-full bg-[rgb(var(--surface-panel-strong))] border border-[rgb(var(--border-subtle)/0.15)] px-2 py-1.5 shadow-[0_8px_24px_rgb(var(--shadow-color)/0.15)] pop-in`}
          onMouseEnter={() => setShowReactions(true)}
        >
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => { onReact?.(message._id, emoji); setShowReactions(false) }}
              className={`text-lg transition-transform hover:scale-125 ${userReacted(emoji) ? 'scale-110' : ''}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default MessageBubble