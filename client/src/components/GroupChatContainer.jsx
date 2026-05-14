import { useEffect, useRef, useState } from 'react';
import assets from '../assets/assets';
import { useChatStore } from '../store/useChatStore.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { toast } from 'react-hot-toast';
import MessageBubble from './ui/MessageBubble';
import TypingIndicator from './ui/TypingIndicator';
import EmojiPicker from './ui/EmojiPicker';
import MediaViewer from './ui/MediaViewer';
import GroupInfoModal from './GroupInfoModal';
import ForwardMessageModal from './ForwardMessageModal';

const GroupChatContainer = () => {
    const { groupMessages, selectedGroup, setSelectedGroup, getGroupMessages, sendGroupMessage, setGroupMessages, toggleReaction } = useChatStore();
    const { authUser } = useAuthStore();
    const scrollEnd = useRef();
    const [input, setInput] = useState('');
    const [showEmoji, setShowEmoji] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [mediaViewer, setMediaViewer] = useState(null);
    const [replyingTo, setReplyingTo] = useState(null);
    const [showInfo, setShowInfo] = useState(false);
    const [forwardMsg, setForwardMsg] = useState(null);
    const [mentionSearch, setMentionSearch] = useState('');
    const [showMentions, setShowMentions] = useState(false);
    const mentionRef = useRef(null);
    const mediaRecorder = useRef(null);
    const audioChunks = useRef([]);

    const handleInputChange = (e) => {
        const val = e.target.value;
        setInput(val);
        const atIndex = val.lastIndexOf('@');
        if (atIndex !== -1 && (atIndex === 0 || val[atIndex - 1] === ' ')) {
            const afterAt = val.slice(atIndex + 1);
            if (!afterAt.includes(' ')) {
                setMentionSearch(afterAt.toLowerCase());
                setShowMentions(true);
                return;
            }
        }
        setShowMentions(false);
    };

    const insertMention = (member) => {
        const atIndex = input.lastIndexOf('@');
        const before = input.slice(0, atIndex);
        const after = input.slice(atIndex).split(' ').slice(1).join(' ');
        setInput(`${before}@${member.fullName} ${after}`);
        setShowMentions(false);
        mentionRef.current?.focus();
    };

    const mentionMembers = selectedGroup?.members
        ?.filter((m) => m.userId?._id !== authUser?._id)
        ?.filter((m) => m.userId?.fullName?.toLowerCase().includes(mentionSearch))
        ?.slice(0, 5) || [];

    const handleSendMessage = async (e) => {
        e?.preventDefault();
        if (input.trim() === '') return;
        const newMsg = await sendGroupMessage({ text: input.trim(), replyTo: replyingTo?._id });
        if (newMsg) {
            setGroupMessages((prev) => {
                if (!prev.some((m) => m._id === newMsg._id)) {
                    return [...prev, newMsg];
                }
                return prev;
            });
        }
        setInput('');
        setReplyingTo(null);
    };

    const handleEditMessage = async () => {
        toast.error('Editing not supported in groups yet');
    }

    const handleDeleteMessage = async () => {
        toast.error('Deleting not supported in groups yet');
    }

    const handleReply = (message) => {
        setReplyingTo(message);
    }

    const handleForward = (message) => {
        setForwardMsg(message);
    }

    const handleSendImage = async (e) => {
        const file = e.target.files[0];
        if (!file || !file.type.startsWith('image/')) {
            toast.error('Please select a valid image file');
            return;
        }
        setIsUploading(true);
        const render = new FileReader();
        render.onloadend = async () => {
            try {
                const newMsg = await sendGroupMessage({ image: render.result, replyTo: replyingTo?._id });
                if (newMsg) {
                    setGroupMessages((prev) => {
                        if (!prev.some((m) => m._id === newMsg._id)) return [...prev, newMsg];
                        return prev;
                    });
                }
                setReplyingTo(null);
                toast.success('Image sent');
            } catch (err) {
                console.error("Error sending image:", err);
                toast.error('Failed to send image');
            }
            setIsUploading(false);
            e.target.value = '';
        };
        render.readAsDataURL(file);
    };

    const handleSendLocation = async () => {
        if (!navigator.geolocation) {
            toast.error('Geolocation is not supported by your browser');
            return;
        }
        setIsUploading(true);
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude } = position.coords;
                    const newMsg = await sendGroupMessage({
                        location: { lat: latitude, lng: longitude },
                        replyTo: replyingTo?._id,
                    });
                    if (newMsg) {
                        setGroupMessages((prev) => {
                            if (!prev.some((m) => m._id === newMsg._id)) return [...prev, newMsg];
                            return prev;
                        });
                    }
                    setReplyingTo(null);
                    toast.success('Location sent');
                } catch (err) {
                    console.error("Error sending location:", err);
                    toast.error('Failed to send location');
                }
                setIsUploading(false);
            },
            () => {
                toast.error('Could not get your location');
                setIsUploading(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleSendFile = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        setIsUploading(true);
        for (const file of files) {
            const render = new FileReader();
            render.onloadend = async () => {
                try {
                    const newMsg = await sendGroupMessage({
                        file: render.result,
                        fileName: file.name,
                        fileSize: file.size,
                        replyTo: replyingTo?._id,
                    });
                    if (newMsg) {
                        setGroupMessages((prev) => {
                            if (!prev.some((m) => m._id === newMsg._id)) return [...prev, newMsg];
                            return prev;
                        });
                    }
                    setReplyingTo(null);
                    toast.success(`${file.name} sent`);
                } catch (err) {
                    console.error("Error sending file:", err);
                    toast.error(`Failed to send ${file.name}`);
                }
            };
            render.readAsDataURL(file);
        }
        setIsUploading(false);
        e.target.value = '';
    };

    const handleEmojiSelect = (emoji) => {
        setInput((prev) => prev + emoji);
        setShowEmoji(false);
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            mediaRecorder.current = recorder;
            audioChunks.current = [];

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) audioChunks.current.push(e.data);
            };

            recorder.onstop = async () => {
                const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
                stream.getTracks().forEach((t) => t.stop());

                setIsUploading(true);
                const render = new FileReader();
                render.onloadend = async () => {
                    try {
                        const newMsg = await sendGroupMessage({ audio: render.result, replyTo: replyingTo?._id });
                        if (newMsg) {
                            setGroupMessages((prev) => {
                                if (!prev.some((m) => m._id === newMsg._id)) return [...prev, newMsg];
                                return prev;
                            });
                        }
                        setReplyingTo(null);
                        toast.success('Voice message sent');
                    } catch (err) {
                        console.error("Error sending voice message:", err);
                        toast.error('Failed to send voice message');
                    }
                    setIsUploading(false);
                };
                render.readAsDataURL(blob);
            };

            recorder.start();
            setIsRecording(true);
        } catch {
            toast.error('Microphone access denied');
        }
    };

    const stopRecording = () => {
        if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
            mediaRecorder.current.stop();
            setIsRecording(false);
        }
    };

    useEffect(() => {
        if (selectedGroup?._id) {
            getGroupMessages(selectedGroup._id);
        } else {
            setGroupMessages([]);
        }
    }, [selectedGroup?._id, getGroupMessages, setGroupMessages]);

    useEffect(() => {
        if (scrollEnd.current && groupMessages) {
            scrollEnd.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [groupMessages]);

    const memberNames = selectedGroup?.members
        ?.filter((m) => m.userId?._id !== authUser?._id)
        ?.slice(0, 3)
        ?.map((m) => m.userId?.fullName)
        ?.join(', ')

    const extraCount = selectedGroup?.members?.length - 3

    return selectedGroup ? (
        <section className='surface-panel-strong flex h-full min-h-0 flex-col rounded-[24px] 3xl:rounded-[28px] 4xl:rounded-[32px]'>
            <div className='flex items-center gap-3 border-b border-[rgb(var(--border-subtle)/0.10)] px-4 py-4 sm:px-5 3xl:px-6 3xl:py-5 4xl:px-7 4xl:py-6'>
                <img src={selectedGroup.avatar || assets.avatar_icon} alt='' className='h-11 w-11 rounded-full object-cover' />
                <div className='min-w-0 flex-1'>
                    <p className='heading-font truncate text-lg font-semibold tracking-tight text-[rgb(var(--text-primary))]'>
                        {selectedGroup.name}
                    </p>
                    <p className='mt-1 text-xs text-[rgb(var(--text-secondary))]'>
                        {memberNames}{extraCount > 0 ? ` +${extraCount}` : ''}
                    </p>
                </div>
                <div className='flex items-center gap-2'>
                    <button onClick={() => setShowInfo(true)} type='button' className='ui-button-secondary !min-h-10 !rounded-full !px-2.5' title='Group info'>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                            <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
                        </svg>
                    </button>
                    <button onClick={() => setSelectedGroup(null)} type='button' className='ui-button-secondary !min-h-11 !rounded-full !px-3 md:hidden'>
                        <img src={assets.arrow_icon} alt='Back' className='max-w-4' />
                    </button>
                </div>
            </div>

            <div className='flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5 3xl:px-6 3xl:py-5 4xl:px-7 4xl:py-6'>
                {groupMessages.map((message, index) => {
                    const isCurrentUser = message.senderId?._id === authUser?._id || message.senderId === authUser?._id;
                    const senderPic = isCurrentUser
                        ? (authUser?.profilePic || assets.avatar_icon)
                        : (message.senderId?.profilePic || assets.avatar_icon);

                    return (
                        <MessageBubble
                            key={message._id || index}
                            message={message}
                            isCurrentUser={isCurrentUser}
                            senderPic={senderPic}
                            onImageClick={(src) => setMediaViewer(src)}
                            onEdit={handleEditMessage}
                            onDelete={handleDeleteMessage}
                            onReply={handleReply}
                            showSender={true}
                            onReact={toggleReaction}
                            authUserId={authUser?._id}
                            onForward={handleForward}
                        />
                    );
                })}
                <div ref={scrollEnd}></div>
            </div>

            <div className='border-t border-[rgb(var(--border-subtle)/0.10)]'>
                {replyingTo && (
                    <div className='flex items-center gap-2 border-b border-[rgb(var(--border-subtle)/0.08)] px-4 py-2 sm:px-5 bg-[rgb(var(--surface-2)/0.4)]'>
                        <div className='h-8 w-[3px] rounded-full bg-[rgb(var(--brand-primary))]' />
                        <div className='min-w-0 flex-1'>
                            <p className='text-xs font-semibold text-[rgb(var(--brand-primary))] truncate'>
                                Replying to {replyingTo.senderId?.fullName || 'someone'}
                            </p>
                            <p className='text-xs text-[rgb(var(--text-muted))] truncate'>
                                {replyingTo.text ? replyingTo.text.substring(0, 60) : replyingTo.image ? 'Photo' : replyingTo.audio ? 'Audio' : replyingTo.file ? replyingTo.fileName || 'Document' : 'Message'}
                            </p>
                        </div>
                        <button type='button' onClick={() => setReplyingTo(null)} className='ui-button-secondary !min-h-8 !rounded-full !px-2 text-[rgb(var(--text-muted))]'>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </button>
                    </div>
                )}
                <div className='flex items-center gap-2 rounded-[22px] border border-[rgb(var(--border-subtle)/0.12)] bg-[rgb(var(--surface-2)/0.72)] px-3 py-3'>
                    <div className='relative'>
                        <button type='button' onClick={() => setShowEmoji(!showEmoji)} className='ui-button-secondary !min-h-10 !rounded-full !px-2.5'>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                                <circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2" /><line x1="9" y1="9" x2="9.01" y2="9" /><line x1="15" y1="9" x2="15.01" y2="9" />
                            </svg>
                        </button>
                        {showEmoji && <EmojiPicker onSelect={handleEmojiSelect} onClose={() => setShowEmoji(false)} />}
                    </div>

                    <div className='relative min-w-0 flex-1'>
                        <input
                            ref={mentionRef}
                            onChange={handleInputChange}
                            value={input}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) handleSendMessage(e);
                                if (e.key === 'Escape') setShowMentions(false);
                            }}
                            type='text' placeholder='Type a message'
                            className='w-full bg-transparent px-2 text-sm text-[rgb(var(--text-primary))] outline-none placeholder:text-[rgb(var(--text-muted))]'
                        />
                        {showMentions && mentionMembers.length > 0 && (
                            <div className='absolute bottom-full left-0 mb-2 z-30 w-56 rounded-[16px] border border-[rgb(var(--border-subtle)/0.12)] bg-[rgb(var(--surface-panel-strong))] p-1.5 shadow-[0_12px_32px_rgb(var(--shadow-color)/0.2)]'>
                                <p className='px-2 py-1 text-[10px] uppercase tracking-[0.1em] text-[rgb(var(--text-muted))]'>Members</p>
                                {mentionMembers.map((m) => (
                                    <button
                                        key={m.userId?._id}
                                        onClick={() => insertMention(m.userId)}
                                        className='flex w-full items-center gap-2 rounded-[12px] px-2 py-2 text-sm text-[rgb(var(--text-primary))] hover:bg-[rgb(var(--surface-2)/0.6)] transition-colors'
                                    >
                                        <img
                                            src={m.userId?.profilePic || assets.avatar_icon}
                                            alt=''
                                            className='h-7 w-7 rounded-full object-cover'
                                        />
                                        <span>{m.userId?.fullName}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <input onChange={handleSendImage} type='file' id='group-image' accept='image/*' hidden />
                    <input onChange={handleSendFile} type='file' id='group-file' multiple hidden />
                    <button
                        type='button'
                        onClick={handleSendLocation}
                        disabled={isUploading}
                        className='ui-button-secondary !min-h-10 !rounded-full !px-2.5'
                        title='Send location'
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                            <circle cx="12" cy="10" r="3" />
                        </svg>
                    </button>
                    <label htmlFor='group-file' className='ui-button-secondary !min-h-10 !rounded-full !px-2.5 cursor-pointer'>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                      </svg>
                    </label>
                    <label htmlFor='group-image' className={`ui-button-secondary !min-h-10 !rounded-full !px-2.5 cursor-pointer ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                        {isUploading ? (
                            <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="10" strokeDasharray="50" strokeDashoffset="50" />
                            </svg>
                        ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
                            </svg>
                        )}
                    </label>

                    {isRecording ? (
                        <button type='button' onClick={stopRecording} className='ui-button-danger !min-h-10 !rounded-full !px-2.5 bg-[rgb(var(--danger))] text-white animate-pulse'>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="12" height="16" rx="2" /></svg>
                        </button>
                    ) : (
                        <button type='button' onClick={startRecording} className='ui-button-secondary !min-h-10 !rounded-full !px-2.5'>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                                <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" /><path d="M19 10v2a7 7 0 01-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
                            </svg>
                        </button>
                    )}

                    <button onClick={handleSendMessage} type='button' className='ui-button-primary !min-h-10 !rounded-full !px-3 scale-press' disabled={!input.trim()}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
                        </svg>
                    </button>
                </div>
            </div>

            <MediaViewer src={mediaViewer} onClose={() => setMediaViewer(null)} />
            {showInfo && (
                <GroupInfoModal onClose={() => setShowInfo(false)} />
            )}
            {forwardMsg && (
                <ForwardMessageModal message={forwardMsg} onClose={() => setForwardMsg(null)} />
            )}
        </section>
    ) : null;
};

export default GroupChatContainer;