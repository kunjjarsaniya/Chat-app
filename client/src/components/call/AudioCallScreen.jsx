import { useRef, useEffect } from 'react'
import { useCallStore } from '../../store/useCallStore.js'
import assets from '../../assets/assets'

const AudioCallScreen = () => {
  const {
    callState, callType, remoteUser, isMuted, isSpeakerOn, callDuration,
    formatDuration, endCall, toggleMute, setIsSpeakerOn, localStream,
  } = useCallStore()

  const audioRef = useRef(null)

  useEffect(() => {
    if (audioRef.current && localStream) {
      audioRef.current.srcObject = localStream
    }
  }, [callState, localStream])

  if (callState === 'idle' || callType !== 'audio') return null

  const statusText = {
    calling: 'Calling...',
    ringing: 'Ringing...',
    connecting: 'Connecting...',
    connected: formatDuration(callDuration),
  }[callState] || ''

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex flex-1 flex-col items-center justify-center px-8">
        <div className="relative mb-8">
          <div className={`h-32 w-32 rounded-full bg-[rgb(var(--surface-2)/0.3)] p-1 ${
            callState === 'ringing' || callState === 'calling' ? 'animate-pulse' : ''
          }`}>
            <img
              src={remoteUser?.profilePic || assets.avatar_icon}
              alt=""
              className="h-full w-full rounded-full object-cover"
            />
          </div>
        </div>

        <h2 className="heading-font text-3xl font-semibold text-white">
          {remoteUser?.fullName || 'Unknown'}
        </h2>

        <p className="mt-3 text-lg text-white/50">
          {statusText}
        </p>
      </div>

      <div className="flex items-center justify-center gap-6 px-8 pb-12">
        <button
          onClick={toggleMute}
          className={`flex h-16 w-16 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95 ${
            isMuted ? 'bg-white text-black' : 'bg-white/10 text-white'
          }`}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {isMuted ? (
              <>
                <line x1="1" y1="1" x2="23" y2="23" />
                <path d="M9 9v3a3 3 0 005.12 2.12M15 9.34V4a3 3 0 00-5.94-.6" />
                <path d="M17 16.95A7 7 0 015 12v-2m14 0v2a7 7 0 01-.11 1.23" />
              </>
            ) : (
              <>
                <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
                <path d="M19 10v2a7 7 0 01-14 0v-2" />
              </>
            )}
          </svg>
        </button>

        <button
          onClick={() => setIsSpeakerOn(!isSpeakerOn)}
          className={`flex h-16 w-16 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95 ${
            isSpeakerOn ? 'bg-white text-black' : 'bg-white/10 text-white'
          }`}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" />
          </svg>
        </button>

        <button
          onClick={endCall}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-[rgb(var(--danger))] text-white shadow-[0_12px_36px_rgb(var(--danger)/0.35)] transition-transform hover:scale-105 active:scale-95"
        >
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 01-2.18 2 19.8 19.8 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.8 12.8 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.8 12.8 0 002.81.7A2 2 0 0122 16.92z" />
          </svg>
        </button>
      </div>
    </div>
  )
}

export default AudioCallScreen
