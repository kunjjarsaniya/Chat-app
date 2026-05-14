import { useEffect } from 'react';
import { socket } from '../lib/socket';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';
import { useCallStore } from '../store/useCallStore';
import { EVENTS } from '../constants/events';

export function useSocket() {
  const { authUser } = useAuthStore();
  const { addMessage, setTyping } = useChatStore();
  const { setIncomingCall } = useCallStore();

  useEffect(() => {
    if (!authUser) return;

    socket.connect();
    socket.emit(EVENTS.JOIN, authUser._id);

    socket.on(EVENTS.NEW_MESSAGE,   (msg)  => addMessage(msg.conversationId, msg));
    socket.on(EVENTS.TYPING_START,  (data) => setTyping(data.conversationId, data.userId, true));
    socket.on(EVENTS.TYPING_STOP,   (data) => setTyping(data.conversationId, data.userId, false));
    socket.on(EVENTS.CALL_OFFER,    (data) => setIncomingCall(data));

    return () => { socket.removeAllListeners(); socket.disconnect(); };
  }, [authUser, addMessage, setTyping, setIncomingCall]);

}
