import { useState, useEffect, useRef } from 'react'
import { useAuthStore } from '../store/useAuthStore.js'
import api from '../lib/api.js'
import assets from '../assets/assets'
import StatusViewer from './StatusViewer'
import { toast } from 'react-hot-toast'

const StatusBar = ({ onStatusUpdate }) => {
    const { authUser } = useAuthStore()
    const [myStatuses, setMyStatuses] = useState([])
    const [friendsStatuses, setFriendsStatuses] = useState([])
    const [showStatusViewer, setShowStatusViewer] = useState(null)
    const [uploading, setUploading] = useState(false)
    const fileRef = useRef(null)

    const fetchStatuses = async () => {
        try {
            const [myRes, friendsRes] = await Promise.all([
                api.get('/status/my'),
                api.get('/status/friends'),
            ])
            if (myRes.data.success) setMyStatuses(myRes.data.statuses)
            if (friendsRes.data.success) setFriendsStatuses(friendsRes.data.statuses)
        } catch (err) {
            console.error('Error fetching statuses:', err)
        }
    }

    useEffect(() => {
        if (authUser) fetchStatuses()
    }, [authUser])

    const handleFileSelect = async (e) => {
        const file = e.target.files?.[0]
        if (!file) return
        if (!file.type.startsWith('image/')) {
            toast.error('Please select an image')
            return
        }
        setUploading(true)
        const reader = new FileReader()
        reader.onloadend = async () => {
            try {
                const { data } = await api.post('/status/create', { media: reader.result })
                if (data.success) {
                    setMyStatuses([data.status, ...myStatuses])
                    onStatusUpdate?.()
                    toast.success('Status posted')
                }
            } catch {
                toast.error('Failed to post status')
            }
            setUploading(false)
            e.target.value = ''
        }
        reader.readAsDataURL(file)
    }

    const handleDeleteStatus = async (statusId) => {
        try {
            await api.delete(`/status/${statusId}`)
            setMyStatuses((prev) => prev.filter((s) => s._id !== statusId))
            toast.success('Status deleted')
        } catch (error) {
            console.error('Failed to delete status:', error)
            toast.error('Failed to delete status')
        }
    }

    const hasUnviewed = friendsStatuses.some((s) => {
        return !s.viewers?.some((v) => v.userId?._id === authUser?._id)
    })

    const allFriendStatusUsers = [...new Map(
        friendsStatuses.map((s) => [s.userId?._id, s])
    ).values()]

    return (
        <>
            <div className='surface-muted rounded-[18px] px-3 py-3'>
                <div className='flex items-center gap-3 overflow-x-auto'>
                    {/* My status */}
                    <div className='flex flex-col items-center gap-1 shrink-0'>
                        <div className='relative'>
                            <div className='h-14 w-14 rounded-full border-2 border-dashed border-[rgb(var(--brand-primary)/0.5)] p-0.5'>
                                <img
                                    src={authUser?.profilePic || assets.avatar_icon}
                                    alt=''
                                    className='h-full w-full rounded-full object-cover cursor-pointer'
                                    onClick={() => {
                                        if (myStatuses.length > 0) setShowStatusViewer({ statuses: myStatuses, index: 0, isMine: true })
                                        else fileRef.current?.click()
                                    }}
                                />
                            </div>
                            <button
                                onClick={() => fileRef.current?.click()}
                                className='absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[rgb(var(--brand-primary))] text-white shadow-md'
                                disabled={uploading}
                            >
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                            </button>
                        </div>
                        <span className='text-[10px] text-[rgb(var(--text-muted))] truncate max-w-14 text-center'>
                            {uploading ? '...' : myStatuses.length > 0 ? 'My status' : 'Add'}
                        </span>
                    </div>

                    {/* Friends status */}
                    {allFriendStatusUsers.map((s) => (
                        <div key={s.userId?._id} className='flex flex-col items-center gap-1 shrink-0'>
                            <div
                                className={`h-14 w-14 rounded-full p-0.5 cursor-pointer ${
                                    hasUnviewed ? 'border-2 border-[rgb(var(--brand-primary))]' : 'border-2 border-[rgb(var(--border-subtle)/0.2)]'
                                }`}
                                onClick={() => {
                                    const userStatuses = friendsStatuses.filter((st) => st.userId?._id === s.userId?._id)
                                    setShowStatusViewer({ statuses: userStatuses, index: 0, isMine: false })
                                }}
                            >
                                <img
                                    src={s.userId?.profilePic || assets.avatar_icon}
                                    alt=''
                                    className='h-full w-full rounded-full object-cover'
                                />
                            </div>
                            <span className='text-[10px] text-[rgb(var(--text-muted))] truncate max-w-14 text-center'>
                                {s.userId?.fullName?.split(' ')[0]}
                            </span>
                        </div>
                    ))}
                </div>
                <input ref={fileRef} type='file' accept='image/*' onChange={handleFileSelect} hidden />
            </div>

            {showStatusViewer && (
                <StatusViewer
                    statuses={showStatusViewer.statuses}
                    initialIndex={showStatusViewer.index}
                    isMine={showStatusViewer.isMine}
                    onClose={() => { setShowStatusViewer(null); fetchStatuses() }}
                    onDelete={handleDeleteStatus}
                    api={api}
                    authUser={authUser}
                />
            )}
        </>
    )
}

export default StatusBar
