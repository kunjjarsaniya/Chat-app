import { useRef, useEffect, useState } from 'react'
import { useCallStore } from '../../store/useCallStore.js'
import assets from '../../assets/assets'

const VideoCallScreen = () => {
  const {
    callState, callType, remoteUser, isMuted, isCameraOn, isSpeakerOn,
    callDuration, formatDuration, endCall, toggleMute, toggleCamera,
    setIsSpeakerOn, localStream, remoteStream,
  } = useCallStore()

  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const [showControls, setShowControls] = useState(true)
  const controlsTimer = useRef(null)

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])


  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream
    }
  }, [callState, remoteStream])


  const handleScreenTap = () => {
    setShowControls(true)
    clearTimeout(controlsTimer.current)
    controlsTimer.current = setTimeout(() => setShowControls(false), 4000)
  }

  useEffect(() => {
    controlsTimer.current = setTimeout(() => setShowControls(false), 4000)
    return () => clearTimeout(controlsTimer.current)
  }, [callState])

  if (callState === 'idle' || callType !== 'video') return null

  const statusText = {
    calling: 'Calling...',
    ringing: 'Ringing...',
    connecting: 'Connecting...',
    connected: formatDuration(callDuration),
  }[callState] || ''

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black" onClick={handleScreenTap}>
      {/* Remote video (fullscreen) */}
      <div className="relative flex-1 bg-gray-900">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="h-full w-full object-cover"
          />
        ) : (

          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <div className={`mx-auto mb-5 h-28 w-28 rounded-full bg-white/5 p-1 ${
                callState === 'calling' || callState === 'ringing' ? 'animate-pulse' : ''
              }`}>
                <img
                  src={remoteUser?.profilePic || assets.avatar_icon}
                  alt=""
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
              <h2 className="heading-font text-2xl font-semibold text-white">
                {remoteUser?.fullName || 'Unknown'}
              </h2>
              <p className="mt-2 text-white/50">{statusText}</p>
            </div>
          </div>
        )}

        {/* Self preview PIP (Instagram-style top-right) */}
        <div className="absolute right-4 top-4 h-44 w-32 overflow-hidden rounded-2xl border-2 border-white/20 shadow-xl">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className={`h-full w-full object-cover ${!isCameraOn ? 'hidden' : ''}`}
          />
          {!isCameraOn && (
            <div className="flex h-full w-full items-center justify-center bg-gray-800">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white/40" strokeWidth="1.5" strokeLinecap="round">
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </svg>
            </div>
          )}
        </div>

        {/* Status bar (top center) */}
        {showControls && (
          <div className="pop-in absolute left-1/2 top-6 -translate-x-1/2 rounded-full bg-black/40 px-4 py-2 backdrop-blur-lg">
            <p className="text-sm text-white/80">{statusText}</p>
          </div>
        )}
      </div>

      {/* Controls (WhatsApp-style bottom) */}
      <div
        className={`flex items-center justify-center gap-5 px-6 py-6 transition-all duration-300 ${
          showControls ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0 pointer-events-none'
        }`}
      >
        <button
          onClick={toggleMute}
          className={`flex h-14 w-14 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95 ${
            isMuted ? 'bg-white text-black' : 'bg-white/10 text-white'
          }`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {isMuted ? (
              <>
                <line x1="1" y1="1" x2="23" y2="23" />
                <path d="M9 9v3a3 3 0 005.12 2.12M15 9.34V4a3 3 0 00-5.94-.6" />
                <path d="M17 16.95A7 7 0 015 12v-2m14 0v2a7 7 0 01-.11 1.23" />
              </>
            ) : (
              <><path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" /><path d="M19 10v2a7 7 0 01-14 0v-2" /></>
            )}
          </svg>
        </button>

        <button
          onClick={endCall}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-[rgb(var(--danger))] text-white shadow-[0_8px_24px_rgb(var(--danger)/0.35)] transition-transform hover:scale-105 active:scale-95"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 01-2.18 2 19.8 19.8 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.8 12.8 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.8 12.8 0 002.81.7A2 2 0 0122 16.92z" />
          </svg>
        </button>

        <button
          onClick={toggleCamera}
          className={`flex h-14 w-14 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95 ${
            !isCameraOn ? 'bg-white text-black' : 'bg-white/10 text-white'
          }`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {!isCameraOn ? (
              <><line x1="1" y1="1" x2="23" y2="23" /><path d="M21 10.5V19a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h3.5" /><circle cx="12" cy="12.5" r="2.5" /></>
            ) : (
              <><polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" ry="2" /></>
            )}
          </svg>
        </button>

        <button
          onClick={() => setIsSpeakerOn(!isSpeakerOn)}
          className={`flex h-14 w-14 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95 ${
            isSpeakerOn ? 'bg-white text-black' : 'bg-white/10 text-white'
          }`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" />
          </svg>
        </button>
      </div>
    </div>
  )
}

export default VideoCallScreen
