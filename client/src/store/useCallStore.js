import { create } from 'zustand';
import { useAuthStore } from './useAuthStore.js';
import api from '../lib/api.js';
import assets from '../assets/assets.js';

let pc = null;
let pendingCandidates = {};
let timerRef = null;
let ringingAudio = null;
let callStartTime = null;

const getIceServers = () => {
  const servers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ]

  const turnUrl = import.meta.env.VITE_TURN_URL
  const turnUsername = import.meta.env.VITE_TURN_USERNAME
  const turnCredential = import.meta.env.VITE_TURN_CREDENTIAL

  if (turnUrl && turnUsername && turnCredential) {
    servers.push({
      urls: turnUrl,
      username: turnUsername,
      credential: turnCredential,
    })
  }

  return { iceServers: servers }
}

export const useCallStore = create((set, get) => {
  // Sound
  const playRinging = () => {
    try {
      if (!ringingAudio) {
        const ctx = new (window.AudioContext || window.webkitAudioContext)()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(440, ctx.currentTime)
        gain.gain.setValueAtTime(0.3, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 0.5)

        setTimeout(() => {
          const osc2 = ctx.createOscillator()
          const gain2 = ctx.createGain()
          osc2.type = 'sine'
          osc2.frequency.setValueAtTime(440, ctx.currentTime)
          gain2.gain.setValueAtTime(0.3, ctx.currentTime)
          gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5)
          osc2.connect(gain2)
          gain2.connect(ctx.destination)
          osc2.start()
          osc2.stop(ctx.currentTime + 0.5)
        }, 600)
      }
    } catch (err) {
      console.error("Ringing audio failed:", err);
    }
  }

  const stopRinging = () => {
    ringingAudio = null
  }



  const startLocalStream = async (video = false) => {
    try {
      const constraints = { audio: true }
      if (video) constraints.video = { width: 640, height: 480, facingMode: 'user' }
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      set({ localStream: stream })
      return stream
    } catch {
      if (!video) {
        try {
          const a = await navigator.mediaDevices.getUserMedia({ audio: true })
          set({ localStream: a })
          return a
        } catch { return null }
      }
      return null
    }
  }

  const stopLocalStream = () => {
    const { localStream } = get()
    if (localStream) {
      localStream.getTracks().forEach(t => { t.stop() })
      set({ localStream: null })
    }
  }

  const createPC = () => {
    const p = new RTCPeerConnection(getIceServers())
    let connTimeout
    const { remoteUser } = get()
    const { socket } = useAuthStore.getState()

    p.onicecandidate = (e) => {
      if (e.candidate && remoteUser?._id) {
        socket?.emit('ice-candidate', { receiverId: remoteUser._id, candidate: e.candidate })
      }
    }

    p.ontrack = (e) => { set({ remoteStream: e.streams[0] }) }

    p.onconnectionstatechange = () => {
      if (p.connectionState === 'connected') {
        clearTimeout(connTimeout)
        get().startTimer()
      }
      if (['disconnected', 'failed'].includes(p.connectionState)) get().endCall()
    }

    connTimeout = setTimeout(() => {
      if (p.connectionState !== 'connected' && p.connectionState !== 'closed') get().endCall()
    }, 45000)

    return p
  }

  const saveCallLog = async (receiverId, callType, status, duration) => {
    const { authUser } = useAuthStore.getState()
    if (!receiverId || !authUser) return
    try {
      await api.post('/messages/call-log', { receiverId, callType, status, duration })
    } catch (err) {
      console.error("Call log save failed:", err);
    }
  }

  return {
    callState: 'idle',
    callType: null,
    remoteUser: null,
    isMuted: false,
    isSpeakerOn: false,
    isCameraOn: true,
    callDuration: 0,
    localStream: null,
    remoteStream: null,

    setCallType: (type) => set({ callType: type }),
    setRemoteUser: (user) => set({ remoteUser: user }),
    setIsSpeakerOn: (isOn) => set({ isSpeakerOn: isOn }),

    formatDuration: (s) => {
      const m = Math.floor(s / 60)
      const sec = s % 60
      return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
    },

    startTimer: () => {
      callStartTime = Date.now()
      set({ callDuration: 0 })
      clearInterval(timerRef)
      timerRef = setInterval(() => {
        set(prev => ({ callDuration: prev.callDuration + 1 }))
      }, 1000)
    },

    stopTimer: () => {
      clearInterval(timerRef)
      timerRef = null
      set({ callDuration: 0 })
    },

    initiateCall: async (user, type) => {
      try {
        set({ remoteUser: user, callType: type, callState: 'calling' })
        stopRinging()

        const stream = await startLocalStream(type === 'video')
        if (!stream) { set({ callState: 'idle' }); return }

        const p = createPC()
        pc = p
        stream.getTracks().forEach(t => p.addTrack(t, stream))

        const offer = await p.createOffer()
        await p.setLocalDescription(offer)

        const { socket } = useAuthStore.getState()
        socket?.emit('call-user', { receiverId: user._id, offer: p.localDescription })
      } catch (err) {
        console.error('Initiate call failed:', err)
        get().endCall()
      }
    },

    answerCall: async (type) => {
      try {
        set({ callType: type, callState: 'connecting' })
        stopRinging()

        const stream = await startLocalStream(type === 'video')
        if (!stream) return

        const p = createPC()
        pc = p
        stream.getTracks().forEach(t => p.addTrack(t, stream))

        const offer = pendingCandidates.offer
        const candidates = pendingCandidates.candidates || []
        pendingCandidates = {}

        await p.setRemoteDescription(new RTCSessionDescription(offer))
        for (const c of candidates) { try { await p.addIceCandidate(new RTCIceCandidate(c)) } catch (e) { console.error("Add ICE failed:", e); } }

        const answer = await p.createAnswer()
        await p.setLocalDescription(answer)
        
        const { remoteUser } = get()
        const { socket } = useAuthStore.getState()
        socket?.emit('answer-call', { callerId: remoteUser._id, answer: p.localDescription })
      } catch (err) {
        console.error('Answer call failed:', err)
        get().endCall()
      }
    },

    declineCall: () => {
      stopRinging()
      const { remoteUser, callType } = get()
      const { socket } = useAuthStore.getState()
      if (remoteUser?._id) {
        socket?.emit('decline-call', { callerId: remoteUser._id })
        saveCallLog(remoteUser._id, callType, 'declined', 0)
      }
      get().cleanup()
    },

    missCall: () => {
      stopRinging()
      const { remoteUser, callType } = get()
      if (remoteUser?._id) {
        saveCallLog(remoteUser._id, callType, 'missed', 0)
      }
      get().cleanup()
    },

    endCall: () => {
      stopRinging()
      const { remoteUser, callState, callType } = get()
      const { socket } = useAuthStore.getState()
      if (remoteUser?._id && pc) {
        const duration = callStartTime ? Math.floor((Date.now() - callStartTime) / 1000) : 0
        socket?.emit('end-call', { receiverId: remoteUser._id })
        saveCallLog(remoteUser._id, callType, 'ended', duration)
      } else if (remoteUser?._id && callState === 'calling') {
        socket?.emit('end-call', { receiverId: remoteUser._id })
        saveCallLog(remoteUser._id, callType, 'missed', 0)
      }
      get().cleanup()
    },

    cleanup: () => {
      get().stopTimer()
      stopRinging()
      if (pc) { pc.close(); pc = null }
      stopLocalStream()
      set({ remoteStream: null })
      pendingCandidates = {}
      callStartTime = null
      set({
        callState: 'idle',
        callType: null,
        remoteUser: null,
        isMuted: false,
        isSpeakerOn: false,
        isCameraOn: true
      })
    },

    toggleMute: () => {
      const { localStream, isMuted } = get()
      if (localStream) {
        const newVal = !isMuted
        localStream.getAudioTracks().forEach(t => { t.enabled = !newVal })
        set({ isMuted: newVal })
      }
    },

    toggleCamera: () => {
      const { localStream, isCameraOn } = get()
      if (localStream) {
        const newVal = !isCameraOn
        localStream.getVideoTracks().forEach(t => { t.enabled = newVal })
        set({ isCameraOn: newVal })
      }
    },

    subscribeToCalls: () => {
      const { socket, authUser } = useAuthStore.getState()
      if (!socket || !authUser) return () => {}

      const onIncomingCall = ({ offer, callerId }) => {
        pendingCandidates = { offer, candidates: [] }
        set({ 
          remoteUser: { _id: callerId, fullName: 'Connecting...', profilePic: assets.avatar_icon },
          callType: 'audio',
          callState: 'ringing'
        })
        playRinging()

        try {
          if (Notification.permission === 'default') Notification.requestPermission()
        } catch (err) {
          console.error("Notification permission request failed:", err);
        }

        // Auto-miss after 30 seconds
        setTimeout(() => {
          if (get().callState === 'ringing') get().missCall()
        }, 30000)
      }

      const onCallAccepted = async ({ answer }) => {
        if (!pc) return
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer))
          for (const c of pendingCandidates.candidates || []) {
            try { await pc.addIceCandidate(new RTCIceCandidate(c)) } catch (e) { console.error("Add ICE failed:", e); }
          }
          pendingCandidates.candidates = []
          set({ callState: 'connected' })
        } catch (err) {
          console.error('Call accept error:', err)
          get().endCall()
        }
      }

      const onIceCandidate = ({ candidate }) => {
        if (pc?.remoteDescription) {
          try { pc.addIceCandidate(new RTCIceCandidate(candidate)) } catch (e) { console.error("Add ICE failed:", e); }
        } else {
          pendingCandidates.candidates?.push(candidate)
        }
      }

      const onCallEnded = () => {
        get().missCall()
      }

      const onCallDeclined = () => {
        const { remoteUser, callType } = get()
        if (remoteUser?._id) {
          saveCallLog(remoteUser._id, callType, 'declined', 0)
        }
        get().cleanup()
      }

      socket.on('incoming-call', onIncomingCall)
      socket.on('call-accepted', onCallAccepted)
      socket.on('ice-candidate', onIceCandidate)
      socket.on('call-ended', onCallEnded)
      socket.on('call-declined', onCallDeclined)

      return () => {
        socket.off('incoming-call', onIncomingCall)
        socket.off('call-accepted', onCallAccepted)
        socket.off('ice-candidate', onIceCandidate)
        socket.off('call-ended', onCallEnded)
        socket.off('call-declined', onCallDeclined)
      }
    },
    
    unsubscribeFromCalls: () => {
      const { socket } = useAuthStore.getState()
      if (socket) {
        socket.off('incoming-call')
        socket.off('call-accepted')
        socket.off('ice-candidate')
        socket.off('call-ended')
        socket.off('call-declined')
      }
    }
  }
})
