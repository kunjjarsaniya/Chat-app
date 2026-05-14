import React, { useState, useRef, useEffect } from 'react';
import { Check, CheckCheck, Reply, SmilePlus, Forward, Trash2, XCircle } from 'lucide-react';
import ImageLightbox from './ImageLightbox';

const EMOJI_LIST = ['❤️', '😂', '😮', '😢', '🙏', '👍'];

const MessageBubble = ({ message, isOwn, showTimestamp, onReply, onReact, onDelete, onDeleteEveryone, onForward }) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);
  const pickerRef = useRef(null);
  const moreActionsRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setShowEmojiPicker(false);
      }
      if (moreActionsRef.current && !moreActionsRef.current.contains(e.target)) {
        setShowMoreActions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const statusIcon = () => {
    if (!isOwn) return null;
    const read = (message.readBy || []).length > 0;
    const delivered = (message.deliveredTo || []).length > 0;
    if (read) return <CheckCheck size={14} className="text-blue-400" />;
    if (delivered) return <CheckCheck size={14} className="text-text-tertiary" />;
    return <Check size={14} className="text-text-tertiary" />;
  };

  const getReplyPreview = () => {
    const reply = message.replyTo;
    if (!reply) return null;
    const replyContent = reply.type === 'image' ? '📷 Photo'
      : reply.type === 'video' ? '🎬 Video'
      : reply.type === 'audio' ? '🎵 Audio'
      : reply.content || '';
    return { senderName: reply.senderId?.name || 'Unknown', content: replyContent };
  };

  const renderReplyPreview = () => {
    const preview = getReplyPreview();
    if (!preview) return null;
    return (
      <div className={`mb-1.5 pl-3 border-l-2 ${isOwn ? 'border-[#06cf9c]' : 'border-[#00a884]'} text-xs`}>
        <p className="font-medium text-[#00a884] text-[11px] truncate">{preview.senderName}</p>
        <p className={`truncate ${isOwn ? 'text-white/70' : 'text-[#8696a0]'}`}>{preview.content}</p>
      </div>
    );
  };

  const renderMedia = () => {
    const { type, mediaUrl, content } = message;
    if (!mediaUrl) return null;

    if (type === 'image') {
      return (
        <>
          <img
            src={mediaUrl}
            alt={content || 'Image'}
            className="max-w-full rounded-lg cursor-pointer hover:opacity-95 transition-opacity"
            style={{ maxHeight: '300px', objectFit: 'cover' }}
            onClick={() => setLightboxOpen(true)}
            loading="lazy"
          />
          {lightboxOpen && (
            <ImageLightbox
              src={mediaUrl}
              alt={content || 'Image'}
              onClose={() => setLightboxOpen(false)}
            />
          )}
        </>
      );
    }

    if (type === 'video') {
      return (
        <div className="relative group">
          <video
            src={mediaUrl}
            className="max-w-full rounded-lg"
            style={{ maxHeight: '300px' }}
            controls
            preload="metadata"
          >
            Your browser does not support video playback.
          </video>
        </div>
      );
    }

    if (type === 'audio') {
      return (
        <div className="flex items-center gap-2 py-1">
          <audio src={mediaUrl} controls className="max-w-[220px] h-9" preload="none">
            Your browser does not support audio playback.
          </audio>
        </div>
      );
    }

    return null;
  };

  if (message.deletedForEveryone) {
    return (
      <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-1 px-2`}>
        <div className={`max-w-[75%] px-3 py-2 rounded-[8px] text-sm italic ${
          isOwn ? 'bg-[#005c4b]/60 text-white/50' : 'bg-[#202c33]/60 text-[#8696a0]'
        }`}>
          <div className="flex items-center gap-1.5">
            <XCircle size={12} />
            <span>This message was deleted</span>
          </div>
        </div>
      </div>
    );
  }

  const hasMedia = message.type && message.type !== 'text' && message.mediaUrl;

  const handleBubbleClick = () => {
    setShowActions(prev => !prev);
    setShowEmojiPicker(false);
    setShowMoreActions(false);
  };

  const handleReact = (emoji) => {
    onReact?.(message._id, emoji);
    setShowEmojiPicker(false);
    setShowActions(false);
  };

  const reactions = message.reactions || [];
  const groupedReactions = reactions.reduce((acc, r) => {
    const existing = acc.find(e => e.emoji === r.emoji);
    if (existing) {
      existing.count++;
    } else {
      acc.push({ emoji: r.emoji, count: 1 });
    }
    return acc;
  }, []);

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-1 px-2 group relative`}>
      <div className={`max-w-[75%] ${isOwn ? 'items-end' : 'items-start'}`}>
        {message.forwardedFrom && (
          <p className="text-[11px] font-medium text-[#00a884] mb-0.5 px-1">Forwarded</p>
        )}
        {renderReplyPreview()}
        <div
          className={`text-sm leading-relaxed break-words ${
            isOwn
              ? 'bg-[#005c4b] text-white'
              : 'bg-[#202c33] text-[#e9edef]'
          } ${
            hasMedia
              ? 'rounded-[8px] overflow-hidden'
              : 'px-3 py-2 rounded-[8px] rounded-br-[4px]'
          }`}
        >
          {hasMedia && (
            <div className={message.content ? 'rounded-t-[8px] overflow-hidden' : ''}>
              {renderMedia()}
            </div>
          )}
          {message.content && (
            <div className={hasMedia ? 'px-3 py-1.5' : ''}>
              <span className="whitespace-pre-wrap">{message.content}</span>
            </div>
          )}
          {showTimestamp && (
            <div className={`flex items-center justify-end gap-[2px] ${
              hasMedia && !message.content ? 'pt-1 px-3 pb-1' : ''
            } ${!hasMedia && !message.content ? 'px-3 py-2' : ''} ${message.content || (hasMedia && message.content === '') ? 'px-3 pb-1' : ''}`}
              style={{ marginTop: (message.content || hasMedia) && hasMedia ? '-2px' : '0' }}
            >
              <span className={`${isOwn ? 'text-white/60' : 'text-[#8696a0]'}`} style={{ fontSize: '10px', lineHeight: '14px' }}>
                {formatTime(message.createdAt)}
              </span>
              {isOwn && <span className="inline-flex ml-[1px]">{statusIcon()}</span>}
            </div>
          )}
        </div>

        {groupedReactions.length > 0 && (
          <div className={`flex flex-wrap gap-0.5 -mt-2 ${isOwn ? 'justify-end' : 'justify-start'}`}>
            {groupedReactions.map((r, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-0.5 bg-[#1f2c33] border border-gray-700/50 rounded-full px-1.5 py-0.5 text-xs shadow-sm"
                style={{ fontSize: '11px' }}
              >
                <span>{r.emoji}</span>
                {r.count > 1 && <span className="text-[#8696a0]">{r.count}</span>}
              </span>
            ))}
          </div>
        )}
      </div>

      {showActions && (
        <div className={`absolute ${isOwn ? 'left-2' : 'right-2'} top-0 -translate-y-1/2 z-20 flex gap-1`}>
          {onReact && (
            <div className="relative" ref={pickerRef}>
              <button
                onClick={(e) => { e.stopPropagation(); setShowEmojiPicker(prev => !prev); setShowActions(false); }}
                className="p-1.5 bg-[#1f2c33] text-[#8696a0] hover:text-[#e9edef] rounded-full shadow-lg hover:bg-[#2a3942] transition-colors"
                title="React"
              >
                <SmilePlus size={14} />
              </button>
              {showEmojiPicker && (
                <div className={`absolute ${isOwn ? 'right-0' : 'left-0'} top-full mt-1 bg-[#1f2c33] border border-gray-700/50 rounded-lg shadow-xl p-1.5 flex gap-1 z-30`}>
                  {EMOJI_LIST.map(emoji => (
                    <button
                      key={emoji}
                      onClick={(e) => { e.stopPropagation(); handleReact(emoji); }}
                      className="text-lg hover:scale-125 transition-transform p-0.5"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {onReply && (
            <button
              onClick={(e) => { e.stopPropagation(); onReply(message); setShowActions(false); }}
              className="p-1.5 bg-[#1f2c33] text-[#8696a0] hover:text-[#e9edef] rounded-full shadow-lg hover:bg-[#2a3942] transition-colors"
              title="Reply"
            >
              <Reply size={14} />
            </button>
          )}
          {(onDelete || onDeleteEveryone || onForward) && (
            <div className="relative" ref={moreActionsRef}>
              <button
                onClick={(e) => { e.stopPropagation(); setShowMoreActions(prev => !prev); setShowActions(false); }}
                className="p-1.5 bg-[#1f2c33] text-[#8696a0] hover:text-[#e9edef] rounded-full shadow-lg hover:bg-[#2a3942] transition-colors"
                title="More"
              >
                <Forward size={14} />
              </button>
              {showMoreActions && (
                <div className={`absolute ${isOwn ? 'right-0' : 'left-0'} top-full mt-1 bg-[#1f2c33] border border-gray-700/50 rounded-lg shadow-xl py-1 min-w-[140px] z-30`}>
                  {onForward && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onForward(message); setShowMoreActions(false); }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-[#e9edef] hover:bg-[#2a3942] transition-colors"
                    >
                      <Forward size={12} />
                      Forward
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onDelete(message._id); setShowMoreActions(false); setShowActions(false); }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-[#e9edef] hover:bg-[#2a3942] transition-colors"
                    >
                      <Trash2 size={12} />
                      Delete for me
                    </button>
                  )}
                  {isOwn && onDeleteEveryone && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onDeleteEveryone(message._id); setShowMoreActions(false); setShowActions(false); }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-red-400 hover:bg-[#2a3942] transition-colors"
                    >
                      <XCircle size={12} />
                      Delete for everyone
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MessageBubble;
