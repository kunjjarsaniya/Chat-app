import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../lib/api.js'
import { socket } from '../lib/socket.js'
import Avatar from '../components/ui/Avatar.jsx'
import { toast } from 'react-hot-toast'

const ICONS = {
  message: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand-primary))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  ),
  follow_request: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--warning))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="8.5" cy="7" r="4" />
      <line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" />
    </svg>
  ),
  follow_accepted: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand-primary))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="8.5" cy="7" r="4" />
      <polyline points="17 11 19 13 23 9" />
    </svg>
  ),
  reaction: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand-primary))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2" /><line x1="9" y1="9" x2="9.01" y2="9" /><line x1="15" y1="9" x2="15.01" y2="9" />
    </svg>
  ),
}

const timeAgo = (date) => {
  const diff = (Date.now() - new Date(date)) / 1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

const NotificationsPage = () => {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [pendingRequests, setPendingRequests] = useState([])

  const fetchAll = useCallback(async () => {
    try {
      const [notifRes, reqRes] = await Promise.all([
        api.get('/notifications'),
        api.get('/follow/requests'),
      ])
      if (notifRes.data.success) {
        setNotifications(notifRes.data.notifications)
        setUnreadCount(notifRes.data.unreadCount)
      }
      if (reqRes.data.success) setPendingRequests(reqRes.data.requests)
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
    setLoading(false)
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  useEffect(() => {
    if (!socket) return
    const handler = (notif) => {
      setNotifications((prev) => [notif, ...prev])
      setUnreadCount((c) => c + 1)
    }
    socket.on('newNotification', handler)
    socket.on('followRequestReceived', fetchAll)
    socket.on('followRequestAccepted', fetchAll)
    return () => {
      socket.off('newNotification', handler)
      socket.off('followRequestReceived', fetchAll)
      socket.off('followRequestAccepted', fetchAll)
    }
  }, [fetchAll])

  const markAllRead = async () => {
    await api.put('/notifications/read-all').catch(() => {})
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)
  }

  const handleAccept = async (requestId) => {
    try {
      await api.post('/follow/accept', { requestId })
      toast.success('Follow request accepted')
      setPendingRequests((prev) => prev.filter((r) => r._id !== requestId))
      fetchAll()
    } catch { toast.error('Failed to accept') }
  }

  const handleDecline = async (requestId) => {
    try {
      await api.post('/follow/decline', { requestId })
      setPendingRequests((prev) => prev.filter((r) => r._id !== requestId))
    } catch { toast.error('Failed to decline') }
  }

  return (
    <div className="min-h-screen px-3 py-3 pb-20 md:px-6 md:py-6 md:pb-6 3xl:px-8 3xl:py-8">
      <div className="mx-auto max-w-2xl 3xl:max-w-3xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="ui-button-secondary md:hidden !min-h-10 !rounded-full !px-3">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            </button>
            <div>
              <h1 className="heading-font text-xl font-semibold text-[rgb(var(--text-primary))] flex items-center gap-2">
                Notifications
                {unreadCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[rgb(var(--brand-primary))] px-1.5 text-xs font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </h1>
              <p className="text-sm text-[rgb(var(--text-secondary))]">Stay updated with your activity</p>
            </div>
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="text-xs text-[rgb(var(--brand-primary))] hover:underline">
              Mark all read
            </button>
          )}
        </div>

        {/* Pending follow requests */}
        <AnimatePresence>
          {pendingRequests.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-4 space-y-2">
              <p className="text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))] px-1">
                Follow Requests ({pendingRequests.length})
              </p>
              {pendingRequests.map((req) => (
                <motion.div
                  key={req._id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20, height: 0 }}
                  className="flex items-center gap-3 rounded-[20px] border border-[rgb(var(--warning)/0.18)] bg-[rgb(var(--warning)/0.06)] p-3"
                >
                  <Avatar src={req.sender?.profilePic} alt={req.sender?.fullName} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[rgb(var(--text-primary))] truncate">{req.sender?.fullName}</p>
                    <p className="text-xs text-[rgb(var(--text-secondary))]">@{req.sender?.username} · wants to follow you</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => handleAccept(req._id)} className="ui-button-primary !min-h-9 !rounded-full !px-4 !text-xs">Accept</button>
                    <button onClick={() => handleDecline(req._id)} className="ui-button-secondary !min-h-9 !rounded-full !px-3 !text-xs">✕</button>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Notifications list */}
        {loading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 rounded-[20px] bg-[rgb(var(--surface-2)/0.4)] animate-pulse" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="rounded-full bg-[rgb(var(--surface-2)/0.6)] p-5 mb-4">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--text-muted))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 01-3.46 0" />
              </svg>
            </div>
            <p className="text-sm text-[rgb(var(--text-secondary))]">No notifications yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            <AnimatePresence>
              {notifications.map((n, i) => (
                <motion.div
                  key={n._id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={`flex items-start gap-3 rounded-[20px] border p-4 transition-all ${
                    !n.isRead
                      ? 'border-[rgb(var(--brand-primary)/0.18)] bg-[rgb(var(--brand-primary)/0.06)]'
                      : 'border-[rgb(var(--border-subtle)/0.10)] bg-[rgb(var(--surface-2)/0.46)]'
                  }`}
                >
                  <div className="relative shrink-0">
                    {n.sender ? (
                      <Avatar src={n.sender.profilePic} alt={n.sender.fullName} size="md" />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-[rgb(var(--surface-2))]" />
                    )}
                    <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[rgb(var(--bg-elevated))]">
                      {ICONS[n.type] || ICONS.message}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-[rgb(var(--text-primary))]">
                      {n.sender && <span className="font-semibold">{n.sender.fullName} </span>}
                      <span className="text-[rgb(var(--text-secondary))]">{n.text}</span>
                    </p>
                    <p className="mt-1 text-xs text-[rgb(var(--text-muted))]">{timeAgo(n.createdAt)}</p>
                  </div>
                  {!n.isRead && (
                    <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[rgb(var(--brand-primary))]" />
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  )
}

export default NotificationsPage
