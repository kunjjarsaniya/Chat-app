import { useState } from 'react'
import { useChatStore } from '../store/useChatStore.js'
import { toast } from 'react-hot-toast'
import Avatar from './ui/Avatar'
import assets from '../assets/assets'

const ForwardMessageModal = ({ message, onClose }) => {
  const { users, groups, forwardMessage } = useChatStore()
  const [selectedTarget, setSelectedTarget] = useState(null)
  const [sending, setSending] = useState(false)

  const handleForward = async () => {
    if (!selectedTarget) {
      toast.error('Select a user or group')
      return
    }
    setSending(true)
    try {
      if (selectedTarget.type === 'user') {
        await forwardMessage(message._id, selectedTarget.id)
      } else {
        // Group forwarding not yet supported server-side
        toast.error('Group forwarding coming soon')
      }
      toast.success('Message forwarded')
      onClose()
    } catch (err) {
      console.error("Error forwarding message:", err);
    }
    setSending(false)
  }

  const allTargets = [
    ...users.map((u) => ({ id: u._id, name: u.fullName, pic: u.profilePic, type: 'user', subtitle: `@${u.username || 'user'}` })),
    ...groups.map((g) => ({ id: g._id, name: g.name, pic: g.avatar || assets.avatar_icon, type: 'group' })),
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="surface-panel-strong mx-4 w-full max-w-md max-h-[70vh] rounded-[24px] flex flex-col shadow-[0_32px_64px_rgb(var(--shadow-color)/0.2)]">
        <div className="flex items-center justify-between p-5 border-b border-[rgb(var(--border-subtle)/0.1)]">
          <h3 className="text-lg font-semibold text-[rgb(var(--text-primary))]">Forward Message</h3>
          <button onClick={onClose} className="text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text-primary))]">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {allTargets.map((target) => (
            <button
              key={target.id + target.type}
              onClick={() => setSelectedTarget(target)}
              className={`flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors ${
                selectedTarget?.id === target.id && selectedTarget?.type === target.type
                  ? 'bg-[rgb(var(--brand-primary)/0.12)]'
                  : 'hover:bg-[rgb(var(--surface-2)/0.6)]'
              }`}
            >
              <Avatar src={target.pic} alt={target.name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[rgb(var(--text-primary))] truncate">{target.name}</p>
                <p className="text-xs text-[rgb(var(--text-muted))]">{target.type === 'user' ? target.subtitle || 'User' : 'Group'}</p>
              </div>
              {selectedTarget?.id === target.id && selectedTarget?.type === target.type && (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand-primary))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
          ))}
        </div>

        <div className="p-5 border-t border-[rgb(var(--border-subtle)/0.1)]">
          <div className="flex items-center gap-3 mb-4 p-3 rounded-[14px] bg-[rgb(var(--surface-2)/0.5)]">
            {message.image ? (
              <img src={message.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
            ) : message.audio ? (
              <div className="h-10 w-10 rounded-lg bg-[rgb(var(--brand-primary)/0.1)] flex items-center justify-center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand-primary))" strokeWidth="2"><path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" /><path d="M19 10v2a7 7 0 01-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" /></svg>
              </div>
            ) : message.file ? (
              <div className="h-10 w-10 rounded-lg bg-[rgb(var(--brand-primary)/0.1)] flex items-center justify-center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand-primary))" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
              </div>
            ) : message.location ? (
              <div className="h-10 w-10 rounded-lg bg-[rgb(var(--brand-primary)/0.1)] flex items-center justify-center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand-primary))" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></svg>
              </div>
            ) : (
              <div className="h-10 w-10 rounded-lg bg-[rgb(var(--surface-3)/0.5)] flex items-center justify-center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[rgb(var(--text-muted))]">Forwarding</p>
              <p className="text-sm truncate text-[rgb(var(--text-primary))]">
                {message.text || (message.image ? 'Photo' : message.audio ? 'Audio' : message.file ? message.fileName || 'Document' : message.location ? '📍 Location' : 'Message')}
              </p>
            </div>
          </div>
          <button
            onClick={handleForward}
            disabled={!selectedTarget || sending}
            className="ui-button-primary w-full rounded-[16px] py-3 text-sm disabled:opacity-40"
          >
            {sending ? 'Forwarding...' : selectedTarget ? `Forward to ${selectedTarget.name}` : 'Select a contact'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ForwardMessageModal