import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/useAuthStore.js'
import api from '../lib/api.js'
import { useChatStore } from '../store/useChatStore.js'
import Avatar from '../components/ui/Avatar.jsx'
import { toast } from 'react-hot-toast'

const PeoplePage = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [pendingRequests, setPendingRequests] = useState([])
  const [searching, setSearching] = useState(false)
  const { onlineUsers, socket } = useAuthStore()
  const { getAllUsers } = useChatStore()
  const navigate = useNavigate()

  const fetchPendingRequests = useCallback(async () => {
    try {
      const { data } = await api.get('/follow/requests')
      if (data.success) setPendingRequests(data.requests)
    } catch (err) {
      console.error("Failed to fetch pending requests:", err);
    }
  }, [])

  useEffect(() => { fetchPendingRequests() }, [fetchPendingRequests])

  useEffect(() => {
    if (!socket) return;
    const handleFollowEvent = () => {
      fetchPendingRequests();
    };
    socket.on("followRequestReceived", handleFollowEvent);
    socket.on("followRequestAccepted", handleFollowEvent);
    return () => {
      socket.off("followRequestReceived", handleFollowEvent);
      socket.off("followRequestAccepted", handleFollowEvent);
    };
  }, [socket, fetchPendingRequests]);

  const handleSearch = useCallback(async (q) => {
    setSearchQuery(q)
    if (!q.trim()) { setSearchResults([]); return }
    setSearching(true)
    try {
      const { data } = await api.get(`/auth/search?q=${encodeURIComponent(q)}`)
      if (data.success) setSearchResults(data.users)
    } catch (err) {
      console.error("Search failed:", err);
    }
    setSearching(false)
  }, [])

  const handleFollow = async (receiverId) => {
    try {
      const { data } = await api.post('/follow/request', { receiverId })
      if (data.success) {
        toast.success('Follow request sent')
        setSearchResults((prev) => prev.map((u) =>
          u._id === receiverId ? { ...u, followStatus: 'pending' } : u
        ))
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request')
    }
  }

  const handleAccept = async (requestId) => {
    try {
      const { data } = await api.post('/follow/accept', { requestId })
      if (data.success) {
        toast.success('Follow request accepted')
        setPendingRequests((prev) => prev.filter((r) => r._id !== requestId))
        getAllUsers()
      }
    } catch (err) {
      console.error("Accept failed:", err);
      toast.error('Failed to accept request')
    }
  }

  const handleDecline = async (requestId) => {
    try {
      const { data } = await api.post('/follow/decline', { requestId })
      if (data.success) {
        toast.success('Request declined')
        setPendingRequests((prev) => prev.filter((r) => r._id !== requestId))
      }
    } catch (err) {
      console.error("Decline failed:", err);
      toast.error('Failed to decline request')
    }
  }

  return (
    <div className="min-h-screen px-3 py-3 pb-20 md:px-6 md:py-6 md:pb-6 3xl:px-8 3xl:py-8 4xl:px-10 4xl:py-10">
      <div className="mx-auto max-w-2xl 3xl:max-w-3xl 4xl:max-w-4xl">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={() => navigate('/')} className="ui-button-secondary md:hidden !min-h-10 !rounded-full !px-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="heading-font text-xl font-semibold text-[rgb(var(--text-primary))]">Search People</h1>
            <p className="text-sm text-[rgb(var(--text-secondary))]">Find and follow people on MitraX</p>
          </div>
        </div>

        <div className="surface-panel-strong rounded-[24px] p-4 sm:p-5 space-y-5 3xl:rounded-[28px] 3xl:p-6 3xl:space-y-6 4xl:rounded-[32px] 4xl:p-8 4xl:space-y-7">
          {/* Search bar */}
          <div className="flex items-center gap-3 rounded-[18px] border border-[rgb(var(--border-subtle)/0.12)] bg-[rgb(var(--surface-2)/0.72)] px-4 py-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[rgb(var(--text-muted))]">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              type="text"
              placeholder="Search by name or @username..."
              className="min-w-0 flex-1 bg-transparent text-sm text-[rgb(var(--text-primary))] outline-none placeholder:text-[rgb(var(--text-muted))]"
              autoFocus
            />
            {searchQuery && (
              <button onClick={() => { setSearchQuery(''); setSearchResults([]) }} className="shrink-0 text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text-primary))]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            )}
          </div>

          {/* Pending follow requests */}
          {pendingRequests.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]">
                Follow requests ({pendingRequests.length})
              </p>
              <AnimatePresence>
              {pendingRequests.map((req) => (
                <motion.div
                  key={req._id}
                  initial={{ opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -20, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="flex items-center justify-between rounded-[18px] border border-[rgb(var(--border-subtle)/0.10)] bg-[rgb(var(--surface-2)/0.46)] p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={req.sender?.profilePic} alt={req.sender?.fullName} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[rgb(var(--text-primary))] truncate">{req.sender?.fullName}</p>
                      <p className="text-xs text-[rgb(var(--text-secondary))]">@{req.sender?.username} · Wants to follow you</p>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => handleAccept(req._id)} className="ui-button-primary !min-h-9 !rounded-full !px-4 !text-xs">
                      Accept
                    </button>
                    <button onClick={() => handleDecline(req._id)} className="ui-button-secondary !min-h-9 !rounded-full !px-4 !text-xs">
                      Decline
                    </button>
                    </div>
                </motion.div>
              ))}
              </AnimatePresence>
            </div>
          )}

          {/* Search results */}
          {searchQuery && (
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]">
                {searching ? 'Searching...' : `${searchResults.length} result${searchResults.length !== 1 ? 's' : ''}`}
              </p>
              {searchResults.length === 0 && !searching && (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <p className="text-sm text-[rgb(var(--text-muted))]">No users found</p>
                  <p className="text-xs text-[rgb(var(--text-muted))] mt-1">Try a different search term</p>
                </div>
              )}
              <AnimatePresence>
              {searchResults.map((user) => {
                const isPending = user.followStatus === 'pending'
                const isAccepted = user.followStatus === 'accepted'
                const isMutual = isAccepted && user.followedBy

                return (
                  <motion.div
                    key={user._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center justify-between rounded-[18px] border border-[rgb(var(--border-subtle)/0.10)] bg-[rgb(var(--surface-2)/0.46)] p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={user.profilePic} alt={user.fullName} online={onlineUsers.includes(user._id)} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[rgb(var(--text-primary))] truncate">{user.fullName}</p>
                        <p className="text-xs text-[rgb(var(--text-secondary))]">
                          @{user.username}
                          {isMutual && <span className="ml-2 text-[rgb(var(--brand-primary))]">· Mutual</span>}
                          {user.followedBy && !isAccepted && <span className="ml-2 text-[rgb(var(--text-muted))]">· Follows you</span>}
                        </p>
                        {user.bio && <p className="text-xs text-[rgb(var(--text-muted))] truncate mt-0.5">{user.bio}</p>}
                      </div>
                    </div>
                    <div className="shrink-0">
                      {isAccepted ? (
                        <span className="text-xs text-[rgb(var(--text-muted))] px-3">Following</span>
                      ) : isPending ? (
                        <span className="text-xs text-[rgb(var(--text-muted))] px-3">Requested</span>
                      ) : (
                        <button
                          onClick={() => handleFollow(user._id)}
                          className="ui-button-primary !min-h-9 !rounded-full !px-4 !text-xs"
                        >
                          Follow
                        </button>
                      )}
                    </div>
                  </motion.div>
                )
              })}
              </AnimatePresence>
            </div>
          )}

          {!searchQuery && pendingRequests.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="rounded-full bg-[rgb(var(--surface-2)/0.6)] p-4 mb-4">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--text-muted))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                  <circle cx="8.5" cy="7" r="4" />
                  <line x1="20" y1="8" x2="20" y2="14" />
                  <line x1="23" y1="11" x2="17" y2="11" />
                </svg>
              </div>
              <p className="text-sm text-[rgb(var(--text-secondary))]">Search for people by name or @username</p>
              <p className="text-xs text-[rgb(var(--text-muted))] mt-1">Send follow requests to connect</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default PeoplePage
