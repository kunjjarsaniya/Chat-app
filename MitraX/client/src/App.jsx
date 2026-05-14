import { useEffect, useRef } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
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
import MobileLayout from './components/layout/MobileLayout';

function App() {
  const { authUser, checkAuth, isCheckingAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authUser) {
      connectSocket();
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

    const handleNewMessage = () => {
      if (window.location.pathname.startsWith('/chat/')) return;
      playMessageSound();
    };

    const handleNewNotification = () => {
      playNotificationSound();
    };

    socket.on('user:counts-updated', handleCountsUpdated);
    socket.on('message:new', handleNewMessage);
    socket.on('notification:new', handleNewNotification);
    return () => {
      socket.off('user:counts-updated', handleCountsUpdated);
      socket.off('message:new', handleNewMessage);
      socket.off('notification:new', handleNewNotification);
    };
  }, [authUser?._id]);

  if (isCheckingAuth && !authUser) {
    return (
      <div className="flex items-center justify-center h-screen bg-background-primary">
        <Loader2 className="w-10 h-10 animate-spin text-brand" />
      </div>
    );
  }

  const AuthRoute = ({ children }) =>
    authUser ? <MobileLayout>{children}</MobileLayout> : <Navigate to="/login" />;

  return (
    <div className="bg-background-primary text-text-primary min-h-screen">
      <Routes>
        <Route path="/" element={<AuthRoute><Home /></AuthRoute>} />
        <Route path="/discover" element={<AuthRoute><Discover /></AuthRoute>} />
        <Route path="/notifications" element={<AuthRoute><Notifications /></AuthRoute>} />
        <Route path="/profile" element={<AuthRoute><Profile /></AuthRoute>} />
        <Route path="/user/:username" element={<AuthRoute><UserProfile /></AuthRoute>} />
        <Route path="/chat/:conversationId" element={authUser ? <ChatThread /> : <Navigate to="/login" />} />
        <Route path="/register" element={!authUser ? <Register /> : <Navigate to="/" />} />
        <Route path="/login" element={!authUser ? <Login /> : <Navigate to="/" />} />
        <Route path="/forgot-password" element={!authUser ? <ForgotPassword /> : <Navigate to="/" />} />
      </Routes>
      <Toaster position="top-center" reverseOrder={false} />
    </div>
  );
}

export default App;
