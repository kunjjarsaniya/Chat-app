import { useState } from 'react'
import { useChatStore } from '../store/useChatStore.js'
import { toast } from 'react-hot-toast'
import Avatar from './ui/Avatar'

const CreateGroupModal = ({ users, onClose }) => {
  const { createGroup, handleSelectGroup } = useChatStore()
  const [step, setStep] = useState('select') // select | name
  const [selectedMembers, setSelectedMembers] = useState([])
  const [groupName, setGroupName] = useState('')

  const toggleMember = (userId) => {
    setSelectedMembers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    )
  }

  const handleCreate = async () => {
    if (!groupName.trim()) {
      toast.error('Please enter a group name')
      return
    }
    if (selectedMembers.length === 0) {
      toast.error('Please select at least one member')
      return
    }
    try {
      const group = await createGroup(groupName.trim(), selectedMembers)
      handleSelectGroup(group)
      onClose()
    } catch {
      // toast already shown by context
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="surface-panel-strong mx-4 w-full max-w-md rounded-[24px] p-6 shadow-[0_32px_64px_rgb(var(--shadow-color)/0.2)]">
        {step === 'select' ? (
          <>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-[rgb(var(--text-primary))]">Add Members</h3>
              <button onClick={onClose} className="text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text-primary))]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="max-h-[300px] space-y-1 overflow-y-auto">
              {users.map((user) => {
                const isSelected = selectedMembers.includes(user._id)
                return (
                  <button
                    key={user._id}
                    onClick={() => toggleMember(user._id)}
                    className={`flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-[rgb(var(--brand-primary)/0.12)]'
                        : 'hover:bg-[rgb(var(--surface-2)/0.6)]'
                    }`}
                  >
                    <Avatar src={user.profilePic} alt={user.fullName} size={36} />
                    <span className="flex-1 text-sm font-medium text-[rgb(var(--text-primary))]">{user.fullName}</span>
                    {isSelected && (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand-primary))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </button>
                )
              })}
            </div>
            <button
              onClick={() => setStep('name')}
              disabled={selectedMembers.length === 0}
              className="ui-button-primary mt-5 w-full rounded-[16px] py-3 text-sm disabled:opacity-40"
            >
              Next ({selectedMembers.length} selected)
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-[rgb(var(--text-primary))]">Group Name</h3>
              <button onClick={onClose} className="text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text-primary))]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mb-4">
              {selectedMembers.map((id) => {
                const user = users.find((u) => u._id === id)
                return user ? (
                  <span key={id} className="rounded-full bg-[rgb(var(--brand-primary)/0.12)] px-3 py-1 text-xs font-medium text-[rgb(var(--brand-primary))]">
                    {user.fullName}
                  </span>
                ) : null
              })}
            </div>
            <input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              placeholder="Enter group name"
              className="ui-input mb-5"
              autoFocus
            />
            <div className="flex gap-3">
              <button onClick={() => setStep('select')} className="ui-button-secondary flex-1 rounded-[16px] py-3 text-sm">
                Back
              </button>
              <button onClick={handleCreate} className="ui-button-primary flex-1 rounded-[16px] py-3 text-sm">
                Create Group
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default CreateGroupModal