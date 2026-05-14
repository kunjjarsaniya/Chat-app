// hooks/useCall.js — WebRTC call state + actions
import { useCallStore } from '../store/useCallStore';

/**
 * Thin hook over useCallStore — keeps components decoupled from store shape.
 *
 * Usage:
 *   const { callState, initiateCall, acceptCall, rejectCall, endCall } = useCall();
 */
export function useCall() {
  const {
    callState,
    incomingCall,
    outgoingCall,
    localStream,
    remoteStream,
    initiateCall,
    acceptCall,
    rejectCall,
    endCall,
  } = useCallStore();

  return {
    callState,
    incomingCall,
    outgoingCall,
    localStream,
    remoteStream,
    initiateCall,
    acceptCall,
    rejectCall,
    endCall,
    isInCall: callState !== 'idle',
    isIncoming: callState === 'incoming',
    isOutgoing: callState === 'outgoing',
    isConnected: callState === 'connected',
  };
}
