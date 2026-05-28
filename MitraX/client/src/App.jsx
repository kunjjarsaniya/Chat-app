import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import { useChatStore } from './store/useChatStore';
import { useFollowStore } from './store/useFollowStore';
import { connectSocket, disconnectSocket, getSocket } from './lib/socket';
import { Toaster } from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { playMessageSound, playNotificationSound } from './lib/sounds';

import Register from './pages/Register';
import Login from './pages/Login';
import Home from './pages/Home';
import ForgotPassword from './pages/ForgotPassword';
import Profile from './pages/Profile';
import UserProfile from './pages/UserProfile';
import Discover from './pages/Discover';
import Notifications from './pages/Notifications';
import ChatThread from './pages/ChatThread';
import Calls from './pages/Calls';
import Events from './pages/Events';
import MobileLayout from './components/layout/MobileLayout';

const ProtectedRoute = ({ authUser, children }) =>
  authUser ? <MobileLayout>{children}</MobileLayout> : <Navigate to="/login" />;

function App() {
  const { authUser, checkAuth, isCheckingAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authUser) {
      connectSocket();
      useChatStore.getState().getConversations();
      useChatStore.getState().initializeSocketListeners();
    } else {
      disconnectSocket();
    }
  }, [authUser]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleCountsUpdated = (data) => {
      if (data.userId === authUser?._id) {
        useAuthStore.getState().updateCounts(data.followersCount, data.followingCount);
      }
    };

    const handleNewMessage = (message) => {
      if (message && message.conversationId) {
        if (window.location.pathname === `/chat/${message.conversationId}`) return;
        const conversation = useChatStore.getState().conversations.find(c => c._id === message.conversationId);
        if (conversation?.isMuted) return;
      } else if (window.location.pathname.startsWith('/chat/')) {
        return;
      }
      playMessageSound();
    };

    const handleNewNotification = () => {
      playNotificationSound();
    };

    const handleFollowRequestSent = () => {
      useFollowStore.getState().getPendingRequests();
    };

    const handleFollowAccepted = (data) => {
      useFollowStore.getState().getPendingRequests();
      useFollowStore.getState().getFollowStatus(data.byUserId);
    };

    const handleFollowDeclined = (data) => {
      useFollowStore.getState().getPendingRequests();
      useFollowStore.getState().getFollowStatus(data.byUserId);
    };

    const handleUserBlocked = (data) => {
      if (data.byUserId === authUser?._id) return;
      useFollowStore.getState().getFollowStatus(data.byUserId);
    };

    const handleUserUnblocked = (data) => {
      if (data.byUserId === authUser?._id) return;
      useFollowStore.getState().getFollowStatus(data.byUserId);
    };

    socket.on('user:counts-updated', handleCountsUpdated);
    socket.on('message:new', handleNewMessage);
    socket.on('notification:new', handleNewNotification);
    socket.on('follow:request-sent', handleFollowRequestSent);
    socket.on('follow:accepted', handleFollowAccepted);
    socket.on('follow:declined', handleFollowDeclined);
    socket.on('user:blocked', handleUserBlocked);
    socket.on('user:unblocked', handleUserUnblocked);
    return () => {
      socket.off('user:counts-updated', handleCountsUpdated);
      socket.off('message:new', handleNewMessage);
      socket.off('notification:new', handleNewNotification);
      socket.off('follow:request-sent', handleFollowRequestSent);
      socket.off('follow:accepted', handleFollowAccepted);
      socket.off('follow:declined', handleFollowDeclined);
      socket.off('user:blocked', handleUserBlocked);
      socket.off('user:unblocked', handleUserUnblocked);
    };
  }, [authUser?._id]);

  if (isCheckingAuth && !authUser) {
    return (
      <div className="flex items-center justify-center h-screen bg-background-primary">
        <Loader2 className="w-10 h-10 animate-spin text-brand-accent" />
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Routes>
        <Route path="/" element={<ProtectedRoute authUser={authUser}><Home /></ProtectedRoute>} />
        <Route path="/discover" element={<ProtectedRoute authUser={authUser}><Discover /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute authUser={authUser}><Notifications /></ProtectedRoute>} />
        <Route path="/calls" element={<ProtectedRoute authUser={authUser}><Calls /></ProtectedRoute>} />
        <Route path="/events" element={<ProtectedRoute authUser={authUser}><Events /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute authUser={authUser}><Profile /></ProtectedRoute>} />
        <Route path="/user/:username" element={<ProtectedRoute authUser={authUser}><UserProfile /></ProtectedRoute>} />
        <Route path="/chat/:conversationId" element={<ProtectedRoute authUser={authUser}><ChatThread /></ProtectedRoute>} />
        <Route path="/register" element={!authUser ? <Register /> : <Navigate to="/" />} />
        <Route path="/login" element={!authUser ? <Login /> : <Navigate to="/" />} />
        <Route path="/forgot-password" element={!authUser ? <ForgotPassword /> : <Navigate to="/" />} />
      </Routes>
      <Toaster position="top-center" reverseOrder={false} />
    </div>
  );
}

export default App;
