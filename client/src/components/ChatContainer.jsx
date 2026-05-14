import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import assets from '../assets/assets';
import { formatLastSeen } from '../lib/utils';

import { useChatStore } from '../store/useChatStore.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { toast } from 'react-hot-toast';
import MessageBubble from './ui/MessageBubble';
import TypingIndicator from './ui/TypingIndicator';
import EmojiPicker from './ui/EmojiPicker';
import MediaViewer from './ui/MediaViewer';
import ForwardMessageModal from './ForwardMessageModal';
import { useCallStore } from '../store/useCallStore.js';
import api from '../lib/api';


const ChatContainer = () => {
    const { messages, selectedUser, setSelectedUser, sendMessage, getMessages, setMessages, toggleReaction } = useChatStore();
    const { authUser, onlineUsers, socket } = useAuthStore();
    const { initiateCall, callState } = useCallStore();
    const scrollEnd = useRef();
    const [input, setInput] = useState('');
    const [showEmoji, setShowEmoji] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [mediaViewer, setMediaViewer] = useState(null);
    const [isTyping, setIsTyping] = useState(false);
    const typingTimeout = useRef(null);
    const mediaRecorder = useRef(null);
    const audioChunks = useRef([]);
    const [replyingTo, setReplyingTo] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [showSearch, setShowSearch] = useState(false);
    const [forwardMsg, setForwardMsg] = useState(null);
    const [imagePreviews, setImagePreviews] = useState([]);
    const searchRef = useRef(null);

    const handleSendMessage = async (e) => {
        e?.preventDefault();
        if (input.trim() === '') return;
        const disappearAfter = parseInt(localStorage.getItem('mitrax_disappear')) || 0;
        await sendMessage({ text: input.trim(), replyTo: replyingTo?._id, disappearAfter: disappearAfter || undefined });
        setInput('');
        setReplyingTo(null);
    };

    const filteredMessages = showSearch && searchQuery.trim()
        ? messages.filter((m) => m.text?.toLowerCase().includes(searchQuery.toLowerCase()))
        : messages;

    const handleEditMessage = async (messageId, text) => {
        try {
            const { data } = await api.put(`/api/messages/edit/${messageId}`, { text })
            if (data.success) {
                setMessages((prev) => prev.map((m) => m._id === messageId ? { ...m, text, edited: true } : m))
                toast.success('Message edited')
            }
        } catch (err) {
            console.error('Failed to edit message:', err)
            toast.error('Failed to edit message')
        }

    }

    const handleDeleteMessage = async (messageId) => {
        try {
            const { data } = await api.delete(`/api/messages/${messageId}`)
            if (data.success) {
                setMessages((prev) => prev.map((m) => m._id === messageId ? { ...m, deleted: true, text: 'This message was deleted', image: undefined, audio: undefined } : m))
                toast.success('Message deleted')
            }
        } catch (err) {
            console.error('Failed to delete message:', err)
            toast.error('Failed to delete message')
        }

    }

    const handleReply = (message) => {
        setReplyingTo(message)
    }

    const handleForward = (message) => {
        setForwardMsg(message)
    }

    const handleSendImage = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        const validFiles = files.filter((f) => f.type.startsWith('image/'));
        if (validFiles.length === 0) {
            toast.error('Please select valid image files');
            return;
        }

            if (validFiles.length === 1) {
            setIsUploading(true);
            const render = new FileReader();
            render.onloadend = async () => {
                try {
                    const disappearAfter = parseInt(localStorage.getItem('mitrax_disappear')) || 0;
                    await sendMessage({ image: render.result, replyTo: replyingTo?._id, disappearAfter: disappearAfter || undefined });
                    setReplyingTo(null);
                    toast.success('Image sent');
                } catch (err) {
                    console.error('Failed to send image:', err)
                    toast.error('Failed to send image');
                }

                setIsUploading(false);
                e.target.value = '';
            };
            render.readAsDataURL(validFiles[0]);
            return;
        }

        // Multiple images: show previews first
        const previews = await Promise.all(
            validFiles.map((f) => new Promise((resolve) => {
                const r = new FileReader();
                r.onloadend = () => resolve({ file: f, dataUrl: r.result });
                r.readAsDataURL(f);
            }))
        );
        setImagePreviews(previews);
        e.target.value = '';
    };

    const sendImagePreviews = async () => {
        setIsUploading(true);
        const disappearAfter = parseInt(localStorage.getItem('mitrax_disappear')) || 0;
        for (const preview of imagePreviews) {
            try {
                await sendMessage({ image: preview.dataUrl, replyTo: replyingTo?._id, disappearAfter: disappearAfter || undefined });
            } catch (err) {
                console.error('Failed to send image:', err);
            }
        }
        setReplyingTo(null);
        setImagePreviews([]);
        setIsUploading(false);
        toast.success('Images sent');
    }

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
                    const disappearAfter = parseInt(localStorage.getItem('mitrax_disappear')) || 0;
                    await sendMessage({
                        location: { lat: latitude, lng: longitude },
                        replyTo: replyingTo?._id,
                        disappearAfter: disappearAfter || undefined
                    });
                    setReplyingTo(null);
                    toast.success('Location sent');
                } catch (err) {
                    console.error('Failed to send location:', err)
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
                    const disappearAfter = parseInt(localStorage.getItem('mitrax_disappear')) || 0;
                    await sendMessage({
                        file: render.result,
                        fileName: file.name,
                        fileSize: file.size,
                        replyTo: replyingTo?._id,
                        disappearAfter: disappearAfter || undefined
                    });
                    setReplyingTo(null);
                    toast.success(`${file.name} sent`);
                } catch (err) {
                    console.error(`Failed to send ${file.name}:`, err)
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
                        const disappearAfter = parseInt(localStorage.getItem('mitrax_disappear')) || 0;
                        await sendMessage({ audio: render.result, replyTo: replyingTo?._id, disappearAfter: disappearAfter || undefined });
                        setReplyingTo(null);
                        toast.success('Voice message sent');
                    } catch (err) {
                        console.error('Failed to send voice message:', err)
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

    const emitTyping = useCallback(() => {
        if (!socket || !selectedUser?._id) return;
        socket.emit('typing', { receiverId: selectedUser._id });
    }, [socket, selectedUser]);

    const handleInputChange = (e) => {
        setInput(e.target.value);
        if (!typingTimeout.current) {
            emitTyping();
        } else {
            clearTimeout(typingTimeout.current);
        }
        typingTimeout.current = setTimeout(() => {
            typingTimeout.current = null;
        }, 2000);
    };

    useEffect(() => {
        if (selectedUser?._id) {
            getMessages(selectedUser._id);
        } else {
            setMessages([]);
        }
    }, [selectedUser?._id, getMessages, setMessages]);


    useEffect(() => {
        if (scrollEnd.current && messages) {
            scrollEnd.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    useEffect(() => {
        if (!socket) return;
        const handleTyping = ({ senderId }) => {
            if (senderId === selectedUser?._id) {
                setIsTyping(true);
                clearTimeout(typingTimeout.current);
                typingTimeout.current = setTimeout(() => setIsTyping(false), 3000);
            }
        };
        socket.on('userTyping', handleTyping);
        return () => {
            socket.off('userTyping', handleTyping);
            clearTimeout(typingTimeout.current);
        };
    }, [socket, selectedUser?._id]);

    return selectedUser ? (
        <motion.section
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className='surface-panel-strong flex h-full min-h-0 flex-col rounded-[24px] 3xl:rounded-[28px] 4xl:rounded-[32px]'
        >
            <div className='flex items-center gap-3 border-b border-[rgb(var(--border-subtle)/0.10)] px-4 py-4 sm:px-5 3xl:px-6 3xl:py-5 4xl:px-7 4xl:py-6'>
                <img src={selectedUser.profilePic || assets.avatar_icon} alt='' className='h-11 w-11 rounded-full object-cover' />
                <div className='min-w-0 flex-1'>
                    <p className='heading-font truncate text-lg font-semibold tracking-tight text-[rgb(var(--text-primary))]'>
                        {selectedUser.fullName}
                    </p>
                    <div className='mt-1 flex items-center gap-2 text-xs text-[rgb(var(--text-secondary))]'>
                        {onlineUsers.includes(selectedUser._id) && <span className='status-dot' />}
                        <span>{onlineUsers.includes(selectedUser._id) ? 'Online' : formatLastSeen(selectedUser.lastSeen)}</span>
                    </div>
                </div>
                <div className='flex items-center gap-2'>
                    {selectedUser && callState === 'idle' && (
                        <>
                            <button
                                onClick={() => setShowSearch(!showSearch)}
                                type='button'
                                className='ui-button-secondary !min-h-10 !rounded-full !px-2.5'
                                title='Search messages'
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                                    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                                </svg>
                            </button>
                            <button
                                onClick={() => initiateCall(selectedUser, 'audio')}
                                type='button'
                                className='ui-button-secondary !min-h-10 !rounded-full !px-2.5'
                                title='Audio call'
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                                    <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" />
                                </svg>
                            </button>
                            <button
                                onClick={() => initiateCall(selectedUser, 'video')}
                                type='button'
                                className='ui-button-secondary !min-h-10 !rounded-full !px-2.5'
                                title='Video call'
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                                    <polygon points="23 7 16 12 23 17 23 7" />
                                    <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                                </svg>
                            </button>
                        </>
                    )}
                    <button onClick={() => setSelectedUser(null)} type='button' className='ui-button-secondary !min-h-11 !rounded-full !px-3 md:hidden'>
                        <img src={assets.arrow_icon} alt='Back' className='max-w-4' />
                    </button>
                </div>
            </div>

            <div className='chat-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5 3xl:px-6 3xl:py-5 4xl:px-7 4xl:py-6'>
                {showSearch && (
                    <div className='sticky top-0 z-10 -mx-4 -mt-4 px-4 pt-4 pb-2 sm:-mx-5 sm:-mt-5 sm:px-5 bg-[rgb(var(--surface-panel-strong))]'>
                        <div className='flex items-center gap-2 rounded-[14px] bg-[rgb(var(--surface-2)/0.6)] px-3 py-2.5 border border-[rgb(var(--border-subtle)/0.12)]'>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[rgb(var(--text-muted))]">
                                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                            <input
                                ref={searchRef}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search messages..."
                                className="min-w-0 flex-1 bg-transparent text-sm text-[rgb(var(--text-primary))] outline-none placeholder:text-[rgb(var(--text-muted))]"
                                autoFocus
                            />
                            {searchQuery && (
                                <button onClick={() => { setSearchQuery(''); setShowSearch(false) }} className="shrink-0 text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text-primary))]">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                    </svg>
                                </button>
                            )}
                        </div>
                        {searchQuery && (
                            <p className='mt-1.5 text-xs text-[rgb(var(--text-muted))]'>
                                {filteredMessages.length} match{filteredMessages.length !== 1 ? 'es' : ''} found
                            </p>
                        )}
                    </div>
                )}
                <AnimatePresence>
                {filteredMessages.map((message, index) => {
                    const isCurrentUser = message.senderId?._id === authUser?._id || message.senderId === authUser?._id;
                    const senderPic = isCurrentUser
                        ? (authUser?.profilePic || assets.avatar_icon)
                        : ((message.senderId?.profilePic || selectedUser?.profilePic) || assets.avatar_icon);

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
                            onReact={toggleReaction}
                            authUserId={authUser?._id}
                            onForward={handleForward}
                        />
                    );
                })}
                </AnimatePresence>
                {filteredMessages.length === 0 && searchQuery && (
                    <div className='flex flex-col items-center justify-center pt-8 text-center'>
                        <p className='text-sm text-[rgb(var(--text-muted))]'>No messages match your search</p>
                    </div>
                )}
                {isTyping && <TypingIndicator name={selectedUser.fullName} />}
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
                                {replyingTo.text
                                    ? replyingTo.text.substring(0, 60)
                                    : replyingTo.image
                                    ? 'Photo'
                                    : replyingTo.audio
                                    ? 'Audio'
                                    : replyingTo.file
                                    ? replyingTo.fileName || 'Document'
                                    : 'Message'}
                            </p>
                        </div>
                        <button
                            type='button'
                            onClick={() => setReplyingTo(null)}
                            className='ui-button-secondary !min-h-8 !rounded-full !px-2 text-[rgb(var(--text-muted))]'
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </button>
                    </div>
                )}
                <div className='flex items-center gap-2 rounded-[22px] border border-[rgb(var(--border-subtle)/0.12)] bg-[rgb(var(--surface-2)/0.72)] px-3 py-3 3xl:px-4 3xl:py-3.5 4xl:px-5 4xl:py-4'>
                    <div className='relative'>
                        <button
                            type='button'
                            onClick={() => setShowEmoji(!showEmoji)}
                            className='ui-button-secondary !min-h-10 !rounded-full !px-2.5'
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                                <circle cx="12" cy="12" r="10" />
                                <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                                <line x1="9" y1="9" x2="9.01" y2="9" />
                                <line x1="15" y1="9" x2="15.01" y2="9" />
                            </svg>
                        </button>
                        {showEmoji && (
                            <EmojiPicker
                                onSelect={handleEmojiSelect}
                                onClose={() => setShowEmoji(false)}
                            />
                        )}
                    </div>

                    <input
                        onChange={handleInputChange}
                        value={input}
                        onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey ? handleSendMessage(e) : null}
                        type='text'
                        placeholder='Type your message'
                        className='min-w-0 flex-1 bg-transparent px-2 text-sm text-[rgb(var(--text-primary))] outline-none placeholder:text-[rgb(var(--text-muted))] 3xl:text-base 4xl:text-lg'
                    />

                    <input onChange={handleSendImage} type='file' id='image' accept='image/*' multiple hidden />
                    <input onChange={handleSendFile} type='file' id='file' multiple hidden />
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
                    <label htmlFor='file' className='ui-button-secondary !min-h-10 !rounded-full !px-2.5 cursor-pointer'>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                      </svg>
                    </label>
                    <label htmlFor='image' className={`ui-button-secondary !min-h-10 !rounded-full !px-2.5 cursor-pointer ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                        {isUploading ? (
                            <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="10" strokeDasharray="50" strokeDashoffset="50" />
                            </svg>
                        ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <polyline points="21 15 16 10 5 21" />
                            </svg>
                        )}
                    </label>

                    {isRecording ? (
                        <button
                            type='button'
                            onClick={stopRecording}
                            className='ui-button-danger !min-h-10 !rounded-full !px-2.5 bg-[rgb(var(--danger))] text-white animate-pulse'
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <rect x="6" y="4" width="12" height="16" rx="2" />
                            </svg>
                        </button>
                    ) : (
                        <button
                            type='button'
                            onClick={startRecording}
                            className='ui-button-secondary !min-h-10 !rounded-full !px-2.5'
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
                                <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
                                <path d="M19 10v2a7 7 0 01-14 0v-2" />
                                <line x1="12" y1="19" x2="12" y2="23" />
                                <line x1="8" y1="23" x2="16" y2="23" />
                            </svg>
                        </button>
                    )}

                    <button
                        onClick={handleSendMessage}
                        type='button'
                        className='ui-button-primary !min-h-10 !rounded-full !px-3 scale-press'
                        disabled={!input.trim()}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="22" y1="2" x2="11" y2="13" />
                            <polygon points="22 2 15 22 11 13 2 9 22 2" />
                        </svg>
                    </button>
                </div>
            </div>

            <MediaViewer src={mediaViewer} onClose={() => setMediaViewer(null)} />
            {imagePreviews.length > 0 && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                    <div className="surface-panel-strong mx-4 w-full max-w-lg rounded-[24px] p-5 shadow-[0_32px_64px_rgb(var(--shadow-color)/0.2)]">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-[rgb(var(--text-primary))]">Send {imagePreviews.length} images</h3>
                            <button onClick={() => setImagePreviews([])} className="text-[rgb(var(--text-muted))] hover:text-[rgb(var(--text-primary))]">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                            </button>
                        </div>
                        <div className="grid max-h-[320px] grid-cols-3 gap-3 overflow-y-auto mb-4">
                            {imagePreviews.map((preview, i) => (
                                <div key={i} className="overflow-hidden rounded-[14px] border border-[rgb(var(--border-subtle)/0.12)]">
                                    <img src={preview.dataUrl} alt="" className="h-24 w-full object-cover" />
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-3">
                            <button onClick={() => setImagePreviews([])} className="ui-button-secondary flex-1 rounded-[16px] py-3 text-sm">Cancel</button>
                            <button onClick={sendImagePreviews} disabled={isUploading} className="ui-button-primary flex-1 rounded-[16px] py-3 text-sm disabled:opacity-40">
                                {isUploading ? 'Sending...' : `Send ${imagePreviews.length} images`}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {forwardMsg && (
                <ForwardMessageModal message={forwardMsg} onClose={() => setForwardMsg(null)} />
            )}
        </motion.section>
    ) : (
        <section className='surface-panel-strong hidden h-full min-h-0 flex-col items-center justify-center rounded-[24px] px-6 text-center md:flex 3xl:rounded-[28px] 3xl:px-8 4xl:rounded-[32px] 4xl:px-10'>
            <div className='rounded-[26px] bg-[rgb(var(--surface-2)/0.76)] p-5 shadow-[0_20px_48px_rgb(var(--shadow-color)/0.12)]'>
                <img src={assets.logo_icon} alt='' className='h-14 w-14' />
            </div>
            <h2 className='heading-font mt-6 text-3xl font-semibold tracking-tight text-[rgb(var(--text-primary))]'>
                Calm conversations, clear focus.
            </h2>
            <p className='mt-3 max-w-md text-base leading-7 text-[rgb(var(--text-secondary))]'>
                Pick a contact to open the workspace. The new theme keeps messaging readable, lightweight, and consistent across every screen size.
            </p>
        </section>
    );
};

export default ChatContainer;
