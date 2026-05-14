import { useState, useEffect, useRef, useCallback } from 'react'

import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../../store/useAuthStore.js'
import api from '../../lib/api.js'
import Avatar from './Avatar.jsx'

// ── Story Viewer Overlay ──────────────────────────────────────────────────────
const StoryViewer = ({ groups, startIndex, onClose }) => {
  const [groupIdx, setGroupIdx] = useState(startIndex)
  const [storyIdx, setStoryIdx] = useState(0)
  const [progress, setProgress] = useState(0)
  const timerRef = useRef(null)
  const DURATION = 5000

  const group = groups[groupIdx]
  const story = group?.stories[storyIdx]

  const markViewed = useCallback((id) => api.post(`/api/stories/${id}/view`).catch(() => {}), [])

  useEffect(() => {

    if (!story) return
    markViewed(story._id)
    setProgress(0)
    clearInterval(timerRef.current)
    const start = Date.now()
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - start
      const pct = Math.min((elapsed / DURATION) * 100, 100)
      setProgress(pct)
      if (pct >= 100) advance()
    }, 50)
    return () => clearInterval(timerRef.current)
  }, [groupIdx, storyIdx, advance, markViewed, story])



  const advance = useCallback(() => {
    clearInterval(timerRef.current)
    if (storyIdx < group.stories.length - 1) {
      setStoryIdx((i) => i + 1)
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx((i) => i + 1)
      setStoryIdx(0)
    } else {
      onClose()
    }
  }, [groupIdx, storyIdx, group.stories.length, groups.length, onClose])


  const retreat = () => {
    clearInterval(timerRef.current)
    if (storyIdx > 0) {
      setStoryIdx((i) => i - 1)
    } else if (groupIdx > 0) {
      setGroupIdx((i) => i - 1)
      setStoryIdx(0)
    }
  }

  if (!story) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
      onClick={onClose}
    >
      <div
        className="relative h-full w-full max-w-sm overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Progress bars */}
        <div className="absolute top-3 left-3 right-3 z-10 flex gap-1">
          {group.stories.map((_, i) => (
            <div key={i} className="h-0.5 flex-1 rounded-full bg-white/30 overflow-hidden">
              <div
                className="h-full bg-white transition-none"
                style={{ width: i < storyIdx ? '100%' : i === storyIdx ? `${progress}%` : '0%' }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-7 left-3 right-3 z-10 flex items-center gap-2">
          <Avatar src={group.author.profilePic} alt={group.author.fullName} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate">{group.author.fullName}</p>
            <p className="text-xs text-white/60">
              {new Date(story.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white p-1">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>

        {/* Media */}
        {story.mediaType === 'video' ? (
          <video src={story.mediaUrl} autoPlay muted loop className="h-full w-full object-cover" />
        ) : (
          <img src={story.mediaUrl} alt="" className="h-full w-full object-cover" />
        )}

        {/* Caption */}
        {story.caption && (
          <div className="absolute bottom-8 left-4 right-4 z-10">
            <p className="text-sm text-white text-center drop-shadow-lg">{story.caption}</p>
          </div>
        )}

        {/* Tap zones */}
        <button className="absolute left-0 top-0 h-full w-1/3 z-10" onClick={retreat} />
        <button className="absolute right-0 top-0 h-full w-1/3 z-10" onClick={advance} />
      </div>
    </motion.div>
  )
}

// ── Stories Bar ───────────────────────────────────────────────────────────────
const StoriesBar = () => {
  const { authUser } = useAuthStore()
  const [groups, setGroups] = useState([])
  const [viewerOpen, setViewerOpen] = useState(false)
  const [viewerStart, setViewerStart] = useState(0)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    api.get('/api/stories/feed')
      .then(({ data }) => { if (data.success) setGroups(data.groups) })
      .catch(() => {})
  }, [])

  const openViewer = (idx) => { setViewerStart(idx); setViewerOpen(true) }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const reader = new FileReader()
    reader.onloadend = async () => {
      try {
        const isVideo = file.type.startsWith('video/')
        const { data } = await api.post('/api/stories', {
          mediaUrl: reader.result,
          mediaType: isVideo ? 'video' : 'image',
        })
        if (data.success) {
          setGroups((prev) => {
            const myIdx = prev.findIndex(g => g.author._id === authUser._id)
            if (myIdx !== -1) {
              const updated = [...prev]
              updated[myIdx] = { ...updated[myIdx], stories: [data.story, ...updated[myIdx].stories], hasUnseen: false }
              return updated
            }
            return [{ author: authUser, stories: [data.story], hasUnseen: false }, ...prev]
          })
        }
      } catch (err) {
        console.error("Story upload failed:", err);
      }
      setUploading(false)
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  if (groups.length === 0) return null

  return (
    <>
      <div className="flex gap-3 overflow-x-auto py-1 px-1 scrollbar-hide">
        {/* Add story button */}
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex shrink-0 flex-col items-center gap-1.5"
        >
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-[rgb(var(--border-subtle)/0.3)] bg-[rgb(var(--surface-2)/0.5)]">
            {uploading ? (
              <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand-primary))" strokeWidth="2"><circle cx="12" cy="12" r="10" strokeDasharray="50" strokeDashoffset="50" /></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand-primary))" strokeWidth="2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            )}
          </div>
          <span className="text-[10px] text-[rgb(var(--text-muted))] w-14 text-center truncate">Add</span>
        </button>
        <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={handleUpload} />

        {/* Story groups */}
        {groups.map((group, idx) => (
          <button
            key={group.author._id}
            onClick={() => openViewer(idx)}
            className="flex shrink-0 flex-col items-center gap-1.5"
          >
            <div className={`rounded-full p-[2px] ${group.hasUnseen ? 'bg-gradient-to-tr from-[rgb(var(--brand-primary))] to-[rgb(var(--brand-accent))]' : 'bg-[rgb(var(--border-subtle)/0.2)]'}`}>
              <div className="rounded-full border-2 border-[rgb(var(--bg-elevated))]">
                <Avatar src={group.author.profilePic} alt={group.author.fullName} size="md" />
              </div>
            </div>
            <span className="text-[10px] text-[rgb(var(--text-secondary))] w-14 text-center truncate">
              {group.author._id === authUser?._id ? 'Your story' : group.author.fullName.split(' ')[0]}
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {viewerOpen && (
          <StoryViewer
            groups={groups}
            startIndex={viewerStart}
            onClose={() => setViewerOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  )
}

export default StoriesBar
