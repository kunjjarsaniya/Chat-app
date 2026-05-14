import { useState, useEffect } from 'react'
import { useChatStore } from '../store/useChatStore.js'
import { useAuthStore } from '../store/useAuthStore.js'
import api from '../lib/api.js'
import { toast } from 'react-hot-toast'
import Avatar from './ui/Avatar'
import assets from '../assets/assets'

const GroupInfoPanel = () => {
  const { selectedGroup, groupMessages, leaveGroup, transferGroupAdmin } = useChatStore()
  const { authUser } = useAuthStore()
  const [msgImages, setMsgImages] = useState([])
  const [showMembers, setShowMembers] = useState(false)
  const [editingDesc, setEditingDesc] = useState(false)
  const [descInput, setDescInput] = useState('')
  const [showMedia, setShowMedia] = useState(false)

  const isAdmin = selectedGroup?.admin?._id === authUser?._id || selectedGroup?.admin === authUser?._id

  useEffect(() => {
    setMsgImages(
      groupMessages.filter((m) => m.image).map((m) => m.image)
    )
  }, [groupMessages])

  if (!selectedGroup) return null

  const handleSaveDesc = async () => {
    try {
      await api.put(`/groups/${selectedGroup._id}/update`, { description: descInput.trim() })
      setEditingDesc(false)
    } catch (err) {
      console.error("Error saving description:", err);
    }
  }

  const handleRemoveMember = async (userId) => {
    if (!confirm('Remove this member?')) return
    try {
      const response = await api.post('/api/groups/remove-member', {
        groupId: selectedGroup._id,
        userId,
      })
      if (response.data.success) {
        window.groups = window.groups?.map((g) => g._id === selectedGroup._id ? response.data.group : g)
        toast.success('Member removed')
      }
    } catch {
      toast.error('Failed to remove member')
    }
  }

  const handleLeaveGroup = async () => {
    if (!confirm('Are you sure you want to leave this group?')) return
    await leaveGroup(selectedGroup._id)
  }

  const members = selectedGroup.members || []
  const onlineMembers = members.filter((m) => window.onlineUsers?.includes(m.userId?._id))

  return (
    <aside className={`surface-panel hidden h-full min-h-0 flex-col rounded-[24px] p-5 text-[rgb(var(--text-primary))] lg:flex 3xl:rounded-[28px] 3xl:p-6 4xl:rounded-[32px] 4xl:p-7`}>
      <div className='flex flex-col items-center gap-3 pt-6 text-center'>
        <Avatar
          src={selectedGroup.avatar || assets.avatar_icon}
          alt={selectedGroup.name}
          size="xl"
        />
        <div className='space-y-2'>
          <h1 className='heading-font mx-auto flex items-center justify-center gap-2 px-6 text-2xl font-semibold tracking-tight'>
            {selectedGroup.name}
          </h1>
          <p className='px-6 text-sm text-[rgb(var(--text-secondary))]'>
            {members.length} member{members.length !== 1 ? 's' : ''}
            {onlineMembers.length > 0 && ` · ${onlineMembers.length} online`}
          </p>
        </div>
      </div>

      <div className='my-5 h-px bg-[rgb(var(--border-subtle)/0.12)]' />

      <div className='min-h-0 flex-1 space-y-4 overflow-y-auto text-sm'>
        {/* Description */}
        <div>
          <p className='mb-1 text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]'>Description</p>
          {editingDesc ? (
            <div className='flex flex-col gap-2'>
              <input
                value={descInput}
                onChange={(e) => setDescInput(e.target.value)}
                className='ui-input !min-h-10'
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleSaveDesc()}
              />
              <div className='flex gap-2'>
                <button onClick={() => setEditingDesc(false)} className='text-xs text-[rgb(var(--text-muted))]'>Cancel</button>
                <button onClick={handleSaveDesc} className='text-xs text-[rgb(var(--brand-primary))] font-semibold'>Save</button>
              </div>
            </div>
          ) : (
            <div className='flex items-center gap-2'>
              <p className='leading-relaxed text-[rgb(var(--text-primary))]'>
                {selectedGroup.description || 'No description set'}
              </p>
              {isAdmin && (
                <button onClick={() => { setDescInput(selectedGroup.description || ''); setEditingDesc(true) }} className='shrink-0 text-[rgb(var(--text-muted))] hover:text-[rgb(var(--brand-primary))]'>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Members */}
        <div>
          <div className='mb-2 flex items-center justify-between'>
            <p className='text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]'>{members.length} Members</p>
            <button onClick={() => setShowMembers(!showMembers)} className='text-xs text-[rgb(var(--brand-primary))] font-medium'>
              {showMembers ? 'Hide' : 'Show all'}
            </button>
          </div>
          <div className={`space-y-1 overflow-y-auto ${showMembers ? 'max-h-[300px]' : 'max-h-[160px]'}`}>
            {members.map((member) => {
              const isMemberAdmin = member.role === 'admin' || member.userId?._id === selectedGroup.admin?._id || member.userId === selectedGroup.admin
              return (
                <div key={member.userId?._id || member._id} className='flex items-center gap-3 rounded-[12px] px-2 py-2 hover:bg-[rgb(var(--surface-2)/0.5)]'>
                  <Avatar src={member.userId?.profilePic} alt={member.userId?.fullName} size={32} />
                  <div className='min-w-0 flex-1'>
                    <p className='text-sm font-medium text-[rgb(var(--text-primary))] truncate'>
                      {member.userId?.fullName || 'Unknown'}
                      {member.userId?._id === authUser?._id && ' (You)'}
                    </p>
                  </div>
                  {isMemberAdmin && <span className='rounded-full bg-[rgb(var(--brand-primary)/0.1)] px-2.5 py-0.5 text-[10px] font-semibold text-[rgb(var(--brand-primary))]'>Admin</span>}
                  {isAdmin && !isMemberAdmin && (
                    <button
                      onClick={() => handleRemoveMember(member.userId?._id)}
                      className='shrink-0 text-[rgb(var(--text-muted))] hover:text-[rgb(var(--danger))]'
                      title='Remove'
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                      </svg>
                    </button>
                  )}
                  {isAdmin && !isMemberAdmin && (
                    <button
                      onClick={async () => {
                        if (confirm(`Make ${member.userId?.fullName} admin?`)) {
                          try { await transferGroupAdmin(selectedGroup._id, member.userId?._id) }
                          catch (err) {
                            console.error("Error transferring admin:", err);
                          }
                        }
                      }}
                      className='shrink-0 text-[rgb(var(--text-muted))] hover:text-[rgb(var(--brand-primary))]'
                      title='Make admin'
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Media */}
        <div>
          <div className='mb-2 flex items-center justify-between'>
            <p className='text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]'>Media</p>
            <button onClick={() => setShowMedia(!showMedia)} className='text-xs text-[rgb(var(--brand-primary))] font-medium'>
              {msgImages.length} files
            </button>
          </div>
          {showMedia && msgImages.length > 0 && (
            <div className='grid grid-cols-3 gap-2'>
              {msgImages.map((url, i) => (
                <div key={i} className='overflow-hidden rounded-[12px] border border-[rgb(var(--border-subtle)/0.1)]'>
                  <img src={url} alt='' className='h-full w-full object-cover' />
                </div>
              ))}
            </div>
          )}
          {msgImages.length === 0 && (
            <p className='text-xs text-[rgb(var(--text-muted))]'>No media shared yet</p>
          )}
        </div>
      </div>

      <div className='mt-5 space-y-2'>
        <button onClick={handleLeaveGroup} className='ui-button-secondary w-full !rounded-[18px] !border-[rgb(var(--danger)/0.16)] !text-[rgb(var(--danger))] hover:!bg-[rgb(var(--danger)/0.08)]'>
          Leave Group
        </button>
      </div>
    </aside>
  )
}

export default GroupInfoPanel