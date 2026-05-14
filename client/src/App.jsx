import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './store/useAuthStore'
import { useUIStore } from './store/useUIStore'
import { useSocket } from './hooks/useSocket'

import SplashPage from './pages/SplashPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import ProfilePage from './pages/ProfilePage'
import SettingsPage from './pages/SettingsPage'
import NotificationsPage from './pages/NotificationsPage'
import PeoplePage from './pages/PeoplePage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'

import BottomNav from './components/navigation/BottomNav'
import CallScreens from './components/call/CallScreens'
import PushNotificationManager from './components/PushNotificationManager'
import PWAInstallPrompt from './components/PWAInstallPrompt'
import PageTransition from './components/shared/PageTransition'
import ProtectedRoute from './components/shared/ProtectedRoute'

const App = () => {
  const { authUser, isCheckingAuth, checkAuth } = useAuthStore()
  const { theme } = useUIStore()
  const location = useLocation()
  
  // Initialize Socket connection
  useSocket()

  useEffect(() => {
    checkAuth()
  }, [checkAuth])


  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const showBottomNav = authUser && !['/login', '/splash'].includes(location.pathname)
  const isSplashSeen = sessionStorage.getItem('mitrax_splash') || localStorage.getItem('mitrax_splash')

  if (isCheckingAuth) {
    return (
      <div className='app-shell' style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--wa-bg-app)' }}>
        <p style={{ color: 'var(--wa-text-muted)' }}>Loading MitraX...</p>
      </div>
    )
  }

  return (
    <div className='app-shell'>
      <Toaster
        toastOptions={{
          style: {
            background: 'var(--wa-bg-elevated)',
            color: 'var(--wa-text-primary)',
            border: '1px solid var(--wa-border)',
          },
        }}
      />
      <PushNotificationManager />
      
      <div className='app-shell__content' style={{ height: '100vh' }}>
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            {/* Public / Splash */}
            <Route path="/splash" element={!authUser ? <PageTransition><SplashPage /></PageTransition> : <Navigate to="/" />} />
            <Route path="/login" element={!authUser ? <PageTransition><LoginPage /></PageTransition> : <Navigate to="/" />} />
            <Route path="/forgot-password" element={!authUser ? <PageTransition><ForgotPasswordPage /></PageTransition> : <Navigate to="/" />} />

            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<PageTransition><HomePage /></PageTransition>} />
              <Route path="/profile" element={<PageTransition><ProfilePage /></PageTransition>} />
              <Route path="/settings" element={<PageTransition><SettingsPage /></PageTransition>} />
              <Route path="/notifications" element={<PageTransition><NotificationsPage /></PageTransition>} />
              <Route path="/people" element={<PageTransition><PeoplePage /></PageTransition>} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={authUser ? <Navigate to="/" /> : (isSplashSeen ? <Navigate to="/login" /> : <Navigate to="/splash" />)} />
          </Routes>
        </AnimatePresence>
      </div>

      {showBottomNav && <BottomNav />}
      <CallScreens />
      <PWAInstallPrompt />
    </div>
  )
}

export default App
