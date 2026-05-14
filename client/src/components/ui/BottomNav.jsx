import { useNavigate, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useAuthStore } from '../store/useAuthStore.js';

const tabs = [
  {
    name: 'Chats',
    path: '/',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'rgb(var(--brand-primary))' : 'none'} stroke={active ? 'rgb(var(--brand-primary))' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
      </svg>
    ),
  },
  {
    name: 'Notifications',
    path: '/notifications',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'rgb(var(--brand-primary))' : 'none'} stroke={active ? 'rgb(var(--brand-primary))' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 01-3.46 0" />
      </svg>
    ),
  },
  {
    name: 'People',
    path: '/people',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? 'rgb(var(--brand-primary))' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 00-3-3.87" />
        <path d="M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
  },
  {
    name: 'Settings',
    path: '/settings',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? 'rgb(var(--brand-primary))' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
      </svg>
    ),
  },
]

const BottomNav = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { axios } = useAuthStore()
  const [unreadNotifs, setUnreadNotifs] = useState(0)

  useEffect(() => {
    axios.get('/api/notifications')
      .then(({ data }) => { if (data.success) setUnreadNotifs(data.unreadCount) })
      .catch(() => {})
  }, [axios])

  // Clear badge when on notifications page
  useEffect(() => {
    if (location.pathname === '/notifications') setUnreadNotifs(0)
  }, [location.pathname])

  return (
    <nav className="surface-panel-strong fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-[rgb(var(--border-subtle)/0.10)] px-2 pb-[env(safe-area-inset-bottom,8px)] pt-2 md:hidden">
      {tabs.map((tab) => {
        const active = location.pathname === tab.path
        const isNotif = tab.path === '/notifications'
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className="relative flex flex-col items-center gap-0.5 rounded-[16px] px-5 py-2 transition-colors"
          >
            {active && (
              <motion.div
                layoutId="bottomNavIndicator"
                className="absolute inset-0 rounded-[16px] bg-[rgb(var(--brand-primary)/0.10)]"
                transition={{ type: 'spring', stiffness: 400, damping: 35 }}
              />
            )}
            <motion.div
              animate={{ scale: active ? 1.1 : 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative"
            >
              {tab.icon(active)}
              {isNotif && unreadNotifs > 0 && (
                <span className="badge-pop absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[rgb(var(--brand-primary))] px-1 text-[9px] font-bold text-white">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              )}
            </motion.div>
            <span className={`relative text-[10px] font-medium transition-colors ${active ? 'text-[rgb(var(--brand-primary))]' : 'text-[rgb(var(--text-muted))]'}`}>
              {tab.name}
            </span>
          </button>
        )
      })}
    </nav>
  )
}

export default BottomNav
