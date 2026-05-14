import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useChatStore } from '../../store/useChatStore.js';
import { BP } from '../../constants/breakpoints.js';

import Sidebar from '../layout/Sidebar.jsx';
import ChatWindow from '../chat/ChatWindow.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import BottomNav from '../navigation/BottomNav.jsx';

export default function AppLayout() {
  const isMobile  = useMediaQuery(`(max-width: ${BP.MOBILE}px)`);
  const isTablet  = useMediaQuery(`(max-width: ${BP.TABLET}px)`);
  const { selectedConversationId } = useChatStore();

  // Mobile: show sidebar OR chat (slide panel)
  if (isMobile) {
    return (
      <div className="mobile-shell" style={{ height: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
        {!selectedConversationId && <Sidebar />}
        {selectedConversationId && (
          <div className="chat-panel-overlay slide-in-left" style={{ flex: 1 }}>
            <ChatWindow />
          </div>
        )}
        {!selectedConversationId && <BottomNav />}
      </div>
    );
  }

  // Tablet: side-by-side
  if (isTablet) {
    return (
      <div style={{ display:'grid', gridTemplateColumns:'280px 1fr', height:'100vh' }}>
        <Sidebar />
        {selectedConversationId ? <ChatWindow /> : <EmptyState />}
      </div>
    );
  }

  // Desktop: sidebar + chat + optional info panel
  return (
    <div style={{ display:'grid', gridTemplateColumns:'340px 1fr', height:'100vh' }}>
      <Sidebar />
      {selectedConversationId ? <ChatWindow /> : <EmptyState />}
    </div>
  );
}
