import { useState } from 'react'
import { useChatStore } from '../store/useChatStore.js'
import { useAuthStore } from '../store/useAuthStore.js'
import api from '../lib/api.js'
import { toast } from 'react-hot-toast'
import Avatar from './ui/Avatar'
import assets from '../assets/assets'

const GroupInfoModal = ({ onClose }) => {
  const { selectedGroup, leaveGroup, transferGroupAdmin } = useChatStore()
  const { authUser } = useAuthStore()
  const [editingDesc, setEditingDesc] = useState(false)
  const [descInput, setDescInput] = useState('')

  const isAdmin = selectedGroup?.admin?._id === authUser?._id || selectedGroup?.admin === authUser?._id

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
      const { data } = await api.post(`/groups/${selectedGroup._id}/remove-member`, {
        userId,
      })
      if (data.success) {
        toast.success('Member removed')
      }
    } catch (err) {
      console.error("Error removing member:", err);
      toast.error('Failed to remove member')
    }
  }

  const handleLeaveGroup = async () => {
    if (!confirm('Are you sure you want to leave this group?')) return
    await leaveGroup(selectedGroup._id)
    onClose()
  }

  const members = selectedGroup?.members || []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="surface-panel-strong mx-4 w-full max-w-md max-h-[80vh] rounded-[24px] flex flex-col overflow-hidden shadow-[0_32px_64px_rgb(var(--shadow-color)/0.2)]">
        <div className="flex items-center justify-between p-5 border-b border-[rgb(var(--border-subtle)/0.1)]">
          <h3 className="text-lg font-semibold text-[rgb(var(--text-primary))]">Group Info</h3>
          <button onClick={onClose} className="text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text-primary))]">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="flex flex-col items-center gap-3 pt-2">
            <Avatar src={selectedGroup?.avatar || assets.avatar_icon} alt={selectedGroup?.name} size="xl" />
            <h2 className="text-xl font-semibold text-[rgb(var(--text-primary))]">{selectedGroup?.name}</h2>
            <p className="text-sm text-[rgb(var(--text-secondary))]">{members.length} member{members.length !== 1 ? 's' : ''}</p>
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))] mb-2">Description</p>
            {editingDesc ? (
              <div className="flex flex-col gap-2">
                <input value={descInput} onChange={(e) => setDescInput(e.target.value)} className="ui-input !min-h-10" autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveDesc()}
                />
                <div className="flex gap-2">
                  <button onClick={() => setEditingDesc(false)} className="text-xs text-[rgb(var(--text-muted))]">Cancel</button>
                  <button onClick={handleSaveDesc} className="text-xs text-[rgb(var(--brand-primary))] font-semibold">Save</button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <p className="text-sm text-[rgb(var(--text-primary))]">{selectedGroup?.description || 'No description set'}</p>
                {isAdmin && (
                  <button onClick={() => { setDescInput(selectedGroup?.description || ''); setEditingDesc(true) }} className="shrink-0 text-[rgb(var(--text-muted))] hover:text-[rgb(var(--brand-primary))]">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))] mb-2">Members</p>
            <div className="space-y-1 max-h-[240px] overflow-y-auto">
              {members.map((member) => {
                const isMemberAdmin = member.role === 'admin' || member.userId?._id === selectedGroup?.admin?._id || member.userId === selectedGroup?.admin
                return (
                  <div key={member.userId?._id || member._id} className="flex items-center gap-3 rounded-[12px] px-2 py-2">
                    <Avatar src={member.userId?.profilePic} alt={member.userId?.fullName} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[rgb(var(--text-primary))] truncate">
                        {member.userId?.fullName || 'Unknown'}{member.userId?._id === authUser?._id && ' (You)'}
                      </p>
                    </div>
                    {isMemberAdmin && <span className="rounded-full bg-[rgb(var(--brand-primary)/0.1)] px-2.5 py-0.5 text-[10px] font-semibold text-[rgb(var(--brand-primary))]">Admin</span>}
                    {isAdmin && !isMemberAdmin && (
                      <button onClick={() => handleRemoveMember(member.userId?._id)} className="shrink-0 text-[rgb(var(--text-muted))] hover:text-[rgb(var(--danger))]" title="Remove">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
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
                        className="shrink-0 text-[rgb(var(--text-muted))] hover:text-[rgb(var(--brand-primary))]"
                        title="Make admin"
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
        </div>

        <div className="p-5 border-t border-[rgb(var(--border-subtle)/0.1)]">
          <button onClick={handleLeaveGroup} className="ui-button-secondary w-full !rounded-[18px] !border-[rgb(var(--danger)/0.16)] !text-[rgb(var(--danger))] hover:!bg-[rgb(var(--danger)/0.08)]">
            Leave Group
          </button>
        </div>
      </div>
    </div>
  )
}

export default GroupInfoModal