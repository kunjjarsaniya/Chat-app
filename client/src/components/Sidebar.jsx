import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import assets from '../assets/assets';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore.js';
import { useChatStore } from '../store/useChatStore.js';
import ThemeToggle from './ThemeToggle.jsx';
import ChatCard from './ui/ChatCard';
import CreateGroupModal from './CreateGroupModal';

const PINNED_KEY = 'mitrax_pinned'
const MUTED_KEY = 'mitrax_muted'

const getPinned = () => {
  try { return JSON.parse(localStorage.getItem(PINNED_KEY) || '[]') }
  catch { return [] }
}
const getMuted = () => {
  try { return JSON.parse(localStorage.getItem(MUTED_KEY) || '[]') }
  catch { return [] }
}

const Sidebar = () => {
    const {
        getAllUsers,
        users,
        selectedUser,
        unseenMessages,
        setUnseenMessages,
        groups,
        selectedGroup,
        getMyGroups,
        handleSelectUser,
        handleSelectGroup,
    } = useChatStore();
    const { logout, onlineUsers, socket } = useAuthStore();
    const [input, setInput] = useState('');
    const [showCreateGroup, setShowCreateGroup] = useState(false);
    const [pinned, setPinned] = useState(getPinned);
    const [muted, setMuted] = useState(getMuted);
    const navigate = useNavigate();

    const togglePin = useCallback((userId) => {
        setPinned((prev) => {
            const next = prev.includes(userId)
                ? prev.filter((id) => id !== userId)
                : [userId, ...prev]
            localStorage.setItem(PINNED_KEY, JSON.stringify(next))
            return next
        })
    }, [])

    const toggleMute = useCallback((userId) => {
        setMuted((prev) => {
            const next = prev.includes(userId)
                ? prev.filter((id) => id !== userId)
                : [...prev, userId]
            localStorage.setItem(MUTED_KEY, JSON.stringify(next))
            return next
        })
    }, [])

    const filteredUsers = input
        ? users.filter((user) => user.fullName.toLowerCase().includes(input.toLowerCase()))
        : users;

    const sortedUsers = [
        ...filteredUsers.filter((u) => pinned.includes(u._id)),
        ...filteredUsers.filter((u) => !pinned.includes(u._id)),
    ]

    const filteredGroups = input
        ? groups.filter((g) => g.name.toLowerCase().includes(input.toLowerCase()))
        : groups;

    useEffect(() => {
        getAllUsers();
        getMyGroups();
    }, [getAllUsers, getMyGroups, onlineUsers]);

    useEffect(() => {
        if (!socket) return;
        const handleFollowAccepted = () => {
            getAllUsers();
            getMyGroups();
        };
        socket.on("followRequestAccepted", handleFollowAccepted);
        socket.on("followRequestReceived", handleFollowAccepted);
        return () => {
            socket.off("followRequestAccepted", handleFollowAccepted);
            socket.off("followRequestReceived", handleFollowAccepted);
        };
    }, [socket, getAllUsers, getMyGroups]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        if (input.trim()) {
            navigate('/people');
        }
    };

    return (
        <motion.aside
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="surface-panel flex h-full min-h-0 flex-col overflow-hidden rounded-[24px] p-4 text-[rgb(var(--text-primary))] sm:p-5 3xl:rounded-[28px] 3xl:p-6 4xl:rounded-[32px] 4xl:p-7"
        >
            <div className='space-y-5 pb-5 3xl:space-y-6 3xl:pb-6 4xl:space-y-7 4xl:pb-7'>
                <div className='flex items-start justify-between gap-3'>
                    <div className='space-y-2'>
                        <div className='flex items-center gap-3'>
                            <div className='rounded-[18px] bg-[rgb(var(--surface-2)/0.75)] p-3'>
                                <img src={assets.logo_icon} alt='logo' className='h-8 w-8' />
                            </div>
                            <div>
                                <p className='heading-font text-xl font-semibold tracking-tight'>MitraX</p>
                                <p className='text-sm text-[rgb(var(--text-secondary))]'>Focused conversations</p>
                            </div>
                        </div>
                        <div className='hidden md:block'>
                            <ThemeToggle />
                        </div>
                    </div>

                    <div className='relative group'>
                        <button type='button' className='ui-button-secondary !min-h-11 !rounded-full !px-3'>
                            <img src={assets.menu_icon} alt='menu' className='max-h-4 opacity-70' />
                        </button>

                        <div className='surface-panel-strong absolute right-0 top-full z-20 mt-2 hidden w-44 rounded-[18px] p-2 text-sm group-hover:block'>
                            <button onClick={() => navigate('/profile')} className='w-full rounded-[14px] px-3 py-2 text-left text-[rgb(var(--text-primary))] transition-colors hover:bg-[rgb(var(--surface-2)/0.7)]'>
                                Edit profile
                            </button>
                            <button onClick={logout} className='w-full rounded-[14px] px-3 py-2 text-left text-[rgb(var(--danger))] transition-colors hover:bg-[rgb(var(--surface-2)/0.7)]'>
                                Logout
                            </button>
                        </div>
                    </div>
                </div>

                <div className='rounded-[18px] border border-[rgb(var(--border-subtle)/0.12)] bg-[rgb(var(--surface-2)/0.72)] px-4 py-3'>
                    <p className='text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]'>Conversations</p>
                    <form onSubmit={handleSearchSubmit} className='mt-3 flex items-center gap-3 rounded-[14px] bg-[rgb(var(--bg-app)/0.24)] px-3 py-3'>
                        <img src={assets.search_icon} alt='search' className='w-4 opacity-60'/>
                        <input
                            onChange={(e) => setInput(e.target.value)}
                            value={input}
                            type='text'
                            placeholder='Search people...'
                            className='w-full bg-transparent text-sm text-[rgb(var(--text-primary))] outline-none placeholder:text-[rgb(var(--text-muted))]'
                        />
                    </form>
                </div>
            </div>

            <div className='min-h-0 space-y-2 overflow-y-auto pr-1'>
                {filteredGroups.length > 0 && (
                    <>
                        <p className='px-1 pt-2 pb-1 text-[11px] uppercase tracking-[0.12em] text-[rgb(var(--text-muted))]'>Groups</p>
                        {filteredGroups.map((group) => (
                            <ChatCard
                                key={group._id}
                                user={{
                                    _id: group._id,
                                    fullName: group.name,
                                    profilePic: group.avatar || assets.avatar_icon,
                                    isGroup: true,
                                }}
                                isSelected={selectedGroup?._id === group._id}
                                subtitle={`Group · ${group.members?.length || 0} members`}
                                onClick={() => handleSelectGroup(group)}
                            />
                        ))}
                    </>
                )}
                {users.length > 0 && (
                    <p className='px-1 pt-2 pb-1 text-[11px] uppercase tracking-[0.12em] text-[rgb(var(--text-muted))]'>
                        {filteredGroups.length > 0 ? 'Mutual Followers' : 'Mutual Followers'}
                    </p>
                )}
                {pinned.length > 0 && sortedUsers.some((u) => pinned.includes(u._id)) && (
                    <>
                        {sortedUsers.filter((u) => pinned.includes(u._id)).map((user) => (
                            <ChatCard
                                key={user._id}
                                user={user}
                                isSelected={selectedUser?._id === user._id}
                                online={onlineUsers.includes(user._id)}
                                unreadCount={unseenMessages[user._id]}
                                pinned={true}
                                muted={muted.includes(user._id)}
                                onTogglePin={() => togglePin(user._id)}
                                onClick={() => {
                                    handleSelectUser(user);
                                    setUnseenMessages((prev) => ({ ...prev, [user._id]: 0 }));
                                }}
                            />
                        ))}
                        <div className='my-2 h-px bg-[rgb(var(--border-subtle)/0.08)]' />
                    </>
                )}
                {sortedUsers.filter((u) => !pinned.includes(u._id)).map((user, index) => (
                    <ChatCard
                        key={user._id || index}
                        user={user}
                        isSelected={selectedUser?._id === user._id}
                        online={onlineUsers.includes(user._id)}
                        unreadCount={unseenMessages[user._id]}
                        muted={muted.includes(user._id)}
                        onTogglePin={() => togglePin(user._id)}
                        onToggleMute={() => toggleMute(user._id)}
                        onClick={() => {
                            handleSelectUser(user);
                            setUnseenMessages((prev) => ({ ...prev, [user._id]: 0 }));
                        }}
                    />
                ))}
                {users.length === 0 && (
                    <div className='flex flex-col items-center justify-center pt-8 text-center'>
                        <p className='text-sm text-[rgb(var(--text-muted))]'>No mutual followers yet</p>
                        <p className='mt-1 text-xs text-[rgb(var(--text-muted))]'>
                            <button onClick={() => navigate('/people')} className='text-[rgb(var(--brand-primary))] hover:underline'>
                                Search people
                            </button>
                            {' '}to find and follow others
                        </p>
                    </div>
                )}
                <button
                    onClick={() => setShowCreateGroup(true)}
                    className='mt-3 w-full rounded-[14px] border border-dashed border-[rgb(var(--border-subtle)/0.2)] px-4 py-3 text-sm text-[rgb(var(--text-muted))] transition-colors hover:border-[rgb(var(--brand-primary)/0.3)] hover:text-[rgb(var(--brand-primary))]'
                >
                    + New Group
                </button>
            </div>

            {showCreateGroup && (
                <CreateGroupModal
                    users={users}
                    onClose={() => setShowCreateGroup(false)}
                />
            )}
        </motion.aside>
    );
};

export default Sidebar;
