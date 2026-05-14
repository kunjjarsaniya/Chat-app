import { useEffect, useState } from 'react'
import { useCallStore } from '../../store/useCallStore.js'
import { useChatStore } from '../../store/useChatStore.js'
import assets from '../../assets/assets'

const IncomingCallModal = () => {
  const { callState, callType, remoteUser, answerCall, declineCall, setCallType, missCall } = useCallStore()
  const { users } = useChatStore()
  const [visible, setVisible] = useState(false)
  const [callerName, setCallerName] = useState('Unknown')

  useEffect(() => {
    if (callState === 'ringing') {
      setVisible(true)
      if (remoteUser?._id && users?.length) {
        const u = users.find(u => u._id === remoteUser._id)
        if (u) setCallerName(u.fullName)
      }
    } else if (callState === 'idle') {
      const t = setTimeout(() => setVisible(false), 300)
      return () => clearTimeout(t)
    }
  }, [callState, remoteUser, users])

  useEffect(() => {
    if (callState !== 'ringing') return
    const t = setTimeout(() => { if (callState === 'ringing') missCall() }, 30000)
    return () => clearTimeout(t)
  }, [callState, missCall])

  if (!visible && callState !== 'ringing') return null

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md transition-opacity duration-300 ${
      callState === 'ringing' ? 'opacity-100' : 'opacity-0 pointer-events-none'
    }`}>
      <div className="pop-in mx-4 w-full max-w-sm">
        <div className="surface-panel-strong rounded-[32px] p-8 text-center">
          <div className="mx-auto mb-5 h-28 w-28 animate-pulse rounded-full bg-[rgb(var(--brand-primary)/0.12)] p-1 shadow-[0_0_60px_rgb(var(--brand-primary)/0.12)]">
            <img src={remoteUser?.profilePic || assets.avatar_icon} alt="" className="h-full w-full rounded-full object-cover" />
          </div>

          <h2 className="heading-font text-2xl font-bold text-[rgb(var(--text-primary))]">{callerName}</h2>
          <p className="mt-2 text-base text-[rgb(var(--text-secondary))]">
            Incoming {callType === 'audio' ? 'audio' : 'video'} call...
          </p>

          <div className="mt-8 flex items-center justify-center gap-8">
            <button onClick={declineCall} className="flex h-16 w-16 flex-col items-center gap-1">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[rgb(var(--danger))] text-white shadow-[0_8px_24px_rgb(var(--danger)/0.35)] transition-transform hover:scale-105 active:scale-95">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="1" y1="1" x2="23" y2="23" />
                  <path d="M16.72 13.75A10.8 10.8 0 0122 18v3a1 1 0 01-1 1h-2a17.8 17.8 0 01-9-2.61" />
                  <path d="M5 8a10.8 10.8 0 014.25-5.72" />
                </svg>
              </span>
              <span className="text-xs text-[rgb(var(--text-muted))]">Decline</span>
            </button>

            <button onClick={() => { setCallType('audio'); answerCall('audio') }} className="flex h-16 w-16 flex-col items-center gap-1">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[rgb(var(--brand-primary))] text-white shadow-[0_8px_24px_rgb(var(--brand-primary)/0.35)] transition-transform hover:scale-105 active:scale-95">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 01-2.18 2 19.8 19.8 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.8 12.8 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.8 12.8 0 002.81.7A2 2 0 0122 16.92z" />
                </svg>
              </span>
              <span className="text-xs text-[rgb(var(--text-muted))]">Audio</span>
            </button>

            <button onClick={() => { setCallType('video'); answerCall('video') }} className="flex h-16 w-16 flex-col items-center gap-1">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[rgb(var(--brand-primary))] text-white shadow-[0_8px_24px_rgb(var(--brand-primary)/0.35)] transition-transform hover:scale-105 active:scale-95">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="23 7 16 12 23 17 23 7" />
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                </svg>
              </span>
              <span className="text-xs text-[rgb(var(--text-muted))]">Video</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default IncomingCallModal
