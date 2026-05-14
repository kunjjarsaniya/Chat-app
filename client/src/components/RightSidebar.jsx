import { useState, useEffect } from 'react';
import { useChatStore } from '../store/useChatStore.js';
import { useAuthStore } from '../store/useAuthStore.js';
import Avatar from './ui/Avatar';
import MediaViewer from './ui/MediaViewer';
import { formatLastSeen } from '../lib/utils';
import { toast } from 'react-hot-toast';

const DISAPPEAR_KEY = 'mitrax_disappear'
const DISAPPEAR_OPTIONS = [
  { label: 'Off', value: 0 },
  { label: '24 hours', value: 24 },
  { label: '7 days', value: 168 },
  { label: '90 days', value: 2160 },
]

const getDisappearDuration = () => {
  try { return parseInt(localStorage.getItem(DISAPPEAR_KEY)) || 0 }
  catch { return 0 }
}

const RightSidebar = () => {
    const { selectedUser, messages, blockUser } = useChatStore();
    const { logout, onlineUsers } = useAuthStore();
    const [msgImages, setMsgImages] = useState([]);
    const [mediaViewer, setMediaViewer] = useState(null);
    const [disappearDuration, setDisappearDuration] = useState(getDisappearDuration);

    useEffect(() => {
        setMsgImages(
            messages.filter((message) => message.image).map((message) => message.image)
        );
    }, [messages]);

    return selectedUser && (
        <aside className={`surface-panel hidden h-full min-h-0 flex-col rounded-[24px] p-5 text-[rgb(var(--text-primary))] lg:flex 3xl:rounded-[28px] 3xl:p-6 4xl:rounded-[32px] 4xl:p-7 ${selectedUser ? '' : 'lg:hidden'}`}>
            <div className='flex flex-col items-center gap-3 pt-6 text-center 3xl:pt-8 3xl:gap-4 4xl:pt-10 4xl:gap-5'>
                <Avatar src={selectedUser.profilePic} alt={selectedUser.fullName} size="xl" />

                <div className='space-y-2'>
                    <h1 className='heading-font mx-auto flex items-center justify-center gap-2 px-6 text-2xl font-semibold tracking-tight'>
                        {onlineUsers.includes(selectedUser._id) && <span className='status-dot'></span>}
                        {selectedUser.fullName}
                    </h1>
                    <p className='px-6 text-sm leading-6 text-[rgb(var(--text-secondary))]'>
                        {selectedUser.bio || 'This user has not added a bio yet.'}
                    </p>
                </div>

                <div className='grid w-full grid-cols-3 gap-3 pt-3'>
                    <div className='surface-muted rounded-[18px] p-3 text-center'>
                        <p className='text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]'>Status</p>
                        <p className='mt-1 text-sm font-medium text-[rgb(var(--text-primary))]'>
                            {onlineUsers.includes(selectedUser._id) ? 'Online' : formatLastSeen(selectedUser.lastSeen) || 'Offline'}
                        </p>
                    </div>
                    <div className='surface-muted rounded-[18px] p-3 text-center'>
                        <p className='text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]'>Followers</p>
                        <p className='mt-1 text-sm font-medium text-[rgb(var(--text-primary))]'>
                            {selectedUser.followersCount || 0}
                        </p>
                    </div>
                    <div className='surface-muted rounded-[18px] p-3 text-center'>
                        <p className='text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]'>Shared</p>
                        <p className='mt-1 text-sm font-medium text-[rgb(var(--text-primary))]'>
                            {msgImages.length} media
                        </p>
                </div>
            </div>

            <div className='my-5 h-px bg-[rgb(var(--border-subtle)/0.12)]' />

            <div className='mb-4'>
                <p className='text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))] mb-2'>Disappearing messages</p>
                <div className='flex flex-wrap gap-2'>
                    {DISAPPEAR_OPTIONS.map((opt) => (
                        <button
                            key={opt.value}
                            onClick={() => {
                                setDisappearDuration(opt.value);
                                localStorage.setItem(DISAPPEAR_KEY, String(opt.value));
                                toast.success(opt.value === 0 ? 'Disappearing messages off' : `Messages disappear after ${opt.label}`);
                            }}
                            className={`rounded-[12px] px-3 py-1.5 text-xs font-medium transition-colors ${
                                disappearDuration === opt.value
                                    ? 'bg-[rgb(var(--brand-primary))] text-white'
                                    : 'bg-[rgb(var(--surface-2)/0.6)] text-[rgb(var(--text-primary))] hover:bg-[rgb(var(--surface-2))]'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
                {disappearDuration > 0 && (
                    <p className='mt-2 text-[11px] text-[rgb(var(--text-muted))]'>
                        New messages will disappear {disappearDuration === 24 ? 'after 24 hours' : disappearDuration === 168 ? 'after 7 days' : 'after 90 days'}
                    </p>
                )}
            </div>
            </div>

            <div className='my-5 h-px bg-[rgb(var(--border-subtle)/0.12)]' />

            <div className='min-h-0 flex-1 text-sm'>
                <p className='text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]'>Media</p>
                <div className='mt-4 grid max-h-[260px] grid-cols-2 gap-3 overflow-y-auto pr-1'>
                    {msgImages.map((url, index) => (
                        <div
                            key={index}
                            onClick={() => setMediaViewer(url)}
                            className='cursor-pointer overflow-hidden rounded-[18px] border border-[rgb(var(--border-subtle)/0.12)] bg-[rgb(var(--surface-2)/0.56)] p-1 transition-transform duration-200 hover:-translate-y-0.5'
                        >
                            <img src={url} alt='' className='h-full w-full rounded-[14px] object-cover' />
                        </div>
                    ))}
                </div>
            </div>

            <button
                onClick={() => {
                    const text = messages.map((m) => {
                        const sender = m.senderId?.fullName || 'Unknown';
                        const time = new Date(m.createdAt).toLocaleString('in-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short', year: 'numeric', hour12: false });
                        let content = m.text || '';
                        if (m.image) content = '[Image]';
                        if (m.audio) content = '[Voice message]';
                        if (m.callLog) content = `[${m.callLog.type} ${m.callLog.callType} call]`;
                        if (m.deleted) content = '[This message was deleted]';
                        return `[${time}] ${sender}: ${content}`;
                    }).join('\n');

                    const blob = new Blob([`Chat with ${selectedUser.fullName}\n${'='.repeat(40)}\n\n${text}`], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `chat-${selectedUser.fullName.replace(/\s+/g, '-').toLowerCase()}.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                    toast.success('Chat exported');
                }}
                className='ui-button-secondary mt-3 w-full !rounded-[18px] !border-[rgb(var(--border-subtle)/0.12)] !text-[rgb(var(--text-muted))] hover:!bg-[rgb(var(--surface-2)/0.7)]'
            >
                Export Chat
            </button>

            <button
                onClick={() => blockUser(selectedUser._id)}
                className='ui-button-secondary mt-3 w-full !rounded-[18px] !border-[rgb(var(--danger)/0.16)] !text-[rgb(var(--danger))] hover:!bg-[rgb(var(--danger)/0.08)]'
            >
                Block User
            </button>

            <button onClick={logout} className='ui-button-secondary mt-3 w-full !rounded-[18px] !border-[rgb(var(--border-subtle)/0.12)] !text-[rgb(var(--text-muted))] hover:!bg-[rgb(var(--surface-2)/0.7)]'>
                Logout
            </button>

            <MediaViewer src={mediaViewer} onClose={() => setMediaViewer(null)} />
        </aside>
    );
};

export default RightSidebar;
