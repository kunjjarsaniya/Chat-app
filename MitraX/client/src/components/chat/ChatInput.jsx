import { useRef, useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Send, Smile, Paperclip, Mic, X, Upload, Reply, Square, FileText, Play, Pause, Trash2, Pencil } from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import { compressImage } from '../../lib/imageCompressor';

const ChatInput = ({ onSend, onSendMedia, disabled, onTypingStart, onTypingStop, replyTo, onCancelReply, editingMessage, onEditSave, onCancelEdit }) => {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const recordingDurationRef = useRef(0);
  const audioPreviewRef = useRef(null);
  const recordedUrlRef = useRef(null);
  const emojiClickLockRef = useRef(false);
  const [value, setValue] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const emojiPickerRef = useRef(null);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const isRecordingPausedRef = useRef(false);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  }, [value]);

  useEffect(() => {
    if (replyTo) textareaRef.current?.focus();
  }, [replyTo]);

  // Pre-fill textarea when entering edit mode
  useEffect(() => {
    if (editingMessage) {
      setValue(editingMessage.content || '');
      textareaRef.current?.focus();
    }
  }, [editingMessage]);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (recordedUrlRef.current) URL.revokeObjectURL(recordedUrlRef.current);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) {
        setShowEmojiPicker(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Handle edit mode
    if (editingMessage) {
      const trimmed = value.trim();
      if (!trimmed || disabled) return;
      onEditSave?.(trimmed);
      setValue('');
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
      return;
    }

    const trimmed = value.trim();
    if (recordedAudio) {
      if (disabled || isUploading) return;
      setIsUploading(true);
      try {
        const file = new File([recordedAudio.blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
        await onSendMedia(file, trimmed || '', replyTo?._id || null);
      } finally {
        setIsUploading(false);
        clearRecordedAudio();
      }
      return;
    }
    if (selectedFile) {
      if (disabled || isUploading) return;
      setIsUploading(true);
      try {
        let fileToSend = selectedFile;
        if (selectedFile.type.startsWith('image/')) {
          fileToSend = await compressImage(selectedFile);
        }
        await onSendMedia(fileToSend, trimmed || '', replyTo?._id || null);
      } finally {
        setIsUploading(false);
        clearFile();
      }
      return;
    }
    if (!trimmed || disabled) return;
    onSend(trimmed, replyTo?._id || null);
    setValue('');
    onCancelReply?.();
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleChange = (e) => {
    setValue(e.target.value);
    if (e.target.value) {
      onTypingStart?.();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleBlur = () => {
    onTypingStop?.();
  };

  const handleAddEmoji = (emoji) => {
    if (emojiClickLockRef.current) return;
    emojiClickLockRef.current = true;
    setValue((currentValue) => `${currentValue}${emoji}`);
    setShowEmojiPicker(false);
    onTypingStart?.();
    textareaRef.current?.focus();
    setTimeout(() => { emojiClickLockRef.current = false; }, 300);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
    e.target.value = '';
  };

  const clearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  const clearRecordedAudio = () => {
    if (recordedUrlRef.current) {
      URL.revokeObjectURL(recordedUrlRef.current);
      recordedUrlRef.current = null;
    }
    setRecordedAudio(null);
    setRecordingDuration(0);
    setIsAudioPlaying(false);
    setAudioCurrentTime(0);
  };

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      recordingDurationRef.current = 0;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        const duration = recordingDurationRef.current;
        if (duration > 0.5) {
          const blob = new Blob(audioChunksRef.current, { type: mimeType });
          const url = URL.createObjectURL(blob);
          recordedUrlRef.current = url;
          setRecordedAudio({ blob, url, duration });
        }
        setRecordingDuration(0);
        setIsRecordingPaused(false);
        isRecordingPausedRef.current = false;
      };

      mediaRecorder.start();
      setIsRecording(true);
      setIsRecordingPaused(false);
      isRecordingPausedRef.current = false;
      setRecordingDuration(0);
      recordingTimerRef.current = setInterval(() => {
        if (!isRecordingPausedRef.current) {
          recordingDurationRef.current += 1;
          setRecordingDuration(prev => prev + 1);
        }
      }, 1000);
    } catch {
      // Permission denied or unsupported.
    }
  }, []);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      isRecordingPausedRef.current = true;
      setIsRecordingPaused(true);
    }
  }, []);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      isRecordingPausedRef.current = false;
      setIsRecordingPaused(false);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setIsRecordingPaused(false);
    isRecordingPausedRef.current = false;
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }, []);

  const cancelRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.ondataavailable = null;
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream?.getTracks().forEach(track => track.stop());
    }
    setIsRecording(false);
    setIsRecordingPaused(false);
    isRecordingPausedRef.current = false;
    setRecordingDuration(0);
    recordingDurationRef.current = 0;
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }, []);

  const toggleAudioPreview = () => {
    if (!audioPreviewRef.current || !recordedAudio) return;
    if (isAudioPlaying) {
      audioPreviewRef.current.pause();
      setIsAudioPlaying(false);
    } else {
      audioPreviewRef.current.play();
      setIsAudioPlaying(true);
    }
  };

  const formatDuration = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const fileName = selectedFile?.name || '';
  const fileSize = selectedFile ? (selectedFile.size / 1024 / 1024).toFixed(1) : 0;
  const isImage = selectedFile?.type?.startsWith('image/');
  const isVideo = selectedFile?.type?.startsWith('video/');
  const isAudio = selectedFile?.type?.startsWith('audio/');
  const canRecord = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

  const showSendButton = value.trim().length > 0 || !!selectedFile || !!recordedAudio;

  return (
    <form onSubmit={handleSubmit} className="border-t border-border/70 bg-background-primary w-full">
      <div className="mx-auto max-w-4xl w-full flex flex-col">
        {replyTo && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="group relative flex items-center gap-3 overflow-hidden border-l-[4px] border-brand bg-surface-glass px-4 py-3 shadow-[inset_0_-1px_0_rgba(0,0,0,0.05)] backdrop-blur-xl"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-brand/5 to-transparent pointer-events-none" />
          <div className="w-9 h-9 rounded-xl bg-brand/10 flex items-center justify-center shrink-0 shadow-sm border border-brand/10">
            <Reply size={18} className="text-brand" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-extrabold text-brand uppercase tracking-[0.05em] mb-0.5">
              Replying to {replyTo.senderId?.name || 'Unknown'}
            </p>
            <p className="text-sm text-text-secondary truncate pr-4 leading-tight">
              {replyTo.type === 'image' ? '📷 Photo' : replyTo.type === 'video' ? '🎬 Video' : replyTo.type === 'audio' ? '🎵 Audio' : replyTo.type === 'file' ? '📄 Document' : replyTo.content || ''}
            </p>
          </div>
          <button 
            type="button" 
            onClick={onCancelReply} 
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/5 transition-all shrink-0"
          >
            <X size={18} className="text-text-tertiary" />
          </button>
        </motion.div>
      )}

      {editingMessage && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="relative flex items-center gap-3 overflow-hidden border-l-[4px] border-brand-accent bg-brand-soft/30 px-4 py-3 backdrop-blur-xl"
        >
          <div className="w-9 h-9 rounded-xl bg-brand-accent/10 flex items-center justify-center shrink-0 shadow-sm border border-brand-accent/10">
            <Pencil size={18} className="text-brand-accent" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-extrabold text-brand-accent uppercase tracking-[0.05em] mb-0.5">Editing message</p>
            <p className="text-sm text-text-secondary truncate pr-4 leading-tight">{editingMessage.content}</p>
          </div>
          <button 
            type="button" 
            onClick={() => { onCancelEdit?.(); setValue(''); }} 
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/5 transition-all shrink-0"
          >
            <X size={18} className="text-brand-accent/50" />
          </button>
        </motion.div>
      )}

      {selectedFile && (
        <div className="flex animate-in items-center gap-3 border-b border-border/40 bg-surface-muted/70 px-4 py-3 duration-200 slide-in-from-bottom-2">
          <div className="relative w-12 h-12 rounded-lg bg-surface border border-border flex items-center justify-center overflow-hidden shrink-0">
            {isImage && previewUrl ? (
              <img src={previewUrl} alt="" className="w-full h-full object-cover" />
            ) : isVideo ? (
              <div className="w-full h-full flex items-center justify-center bg-black/10">
                <span className="text-[10px] font-bold text-text-secondary">VIDEO</span>
              </div>
            ) : isAudio ? (
              <div className="w-full h-full flex items-center justify-center bg-black/10">
                <span className="text-[10px] font-bold text-text-secondary">AUDIO</span>
              </div>
            ) : (
              <FileText size={24} className="text-text-secondary" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary truncate">{fileName}</span>
              {isUploading && <Upload size={14} className="text-brand animate-pulse shrink-0" />}
            </div>
            <span className="text-xs text-text-tertiary">{fileSize} MB</span>
          </div>
          <button
            type="button"
            onClick={clearFile}
            disabled={isUploading}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 text-text-tertiary hover:text-text-primary transition-all shrink-0"
          >
            <X size={18} />
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 px-4 py-3">
        {isRecording ? (
          <div className="flex flex-1 items-center gap-3 rounded-2xl border border-border bg-surface-muted px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 bg-red-500 rounded-full ${isRecordingPaused ? '' : 'animate-pulse'}`} />
              <span className="text-sm text-red-400 font-medium tabular-nums">{formatDuration(recordingDuration)}</span>
            </div>
            <div className="flex-1 h-1 bg-border rounded-full overflow-hidden">
              <div className={`h-full bg-red-500 rounded-full ${isRecordingPaused ? '' : 'animate-pulse'}`} style={{ width: `${Math.min((recordingDuration / 60) * 100, 100)}%` }} />
            </div>
            {isRecordingPaused ? (
              <button type="button" onClick={resumeRecording} className="p-2 bg-brand text-white rounded-full hover:bg-brand-light transition-colors shrink-0" title="Resume recording">
                <Play size={14} />
              </button>
            ) : (
              <button type="button" onClick={pauseRecording} className="p-2 bg-brand text-white rounded-full hover:bg-brand-light transition-colors shrink-0" title="Pause recording">
                <Pause size={14} />
              </button>
            )}
            <button type="button" onClick={cancelRecording} className="p-1.5 text-text-tertiary hover:text-text-danger transition-colors shrink-0" title="Cancel recording">
              <X size={18} />
            </button>
            <button type="button" onClick={stopRecording} className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shrink-0" title="Stop and Preview">
              <Square size={14} />
            </button>
          </div>
        ) : recordedAudio ? (
          <div className="flex flex-1 items-center gap-3 rounded-2xl border border-border bg-surface-muted px-4 py-2.5">
            <button
              type="button"
              onClick={toggleAudioPreview}
              className="w-9 h-9 rounded-full bg-brand flex items-center justify-center shrink-0 hover:bg-brand-light transition-colors"
            >
              {isAudioPlaying ? <Pause size={16} className="text-white" /> : <Play size={16} className="text-white ml-0.5" />}
            </button>
            <audio
              ref={audioPreviewRef}
              src={recordedAudio.url}
              onEnded={() => {
                setIsAudioPlaying(false);
                setAudioCurrentTime(0);
              }}
              onTimeUpdate={(e) => setAudioCurrentTime(e.target.currentTime)}
              className="hidden"
            />
            <input
              type="range"
              min={0}
              max={recordedAudio.duration || 1}
              step={0.05}
              value={audioCurrentTime}
              onChange={(e) => {
                const newTime = parseFloat(e.target.value);
                setAudioCurrentTime(newTime);
                if (audioPreviewRef.current) {
                  audioPreviewRef.current.currentTime = newTime;
                }
              }}
              className="flex-1 h-1 bg-border rounded-lg appearance-none cursor-pointer accent-brand"
            />
            <span className="text-sm text-text-secondary font-medium tabular-nums shrink-0">
              {formatDuration(Math.round(audioCurrentTime))} / {formatDuration(Math.round(recordedAudio.duration))}
            </span>
            <button
              type="button"
              onClick={clearRecordedAudio}
              className="p-1.5 text-text-tertiary hover:text-text-danger transition-colors shrink-0"
              title="Discard recording"
            >
              <Trash2 size={16} />
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className="p-2 bg-brand text-white rounded-full hover:bg-brand-light transition-colors disabled:opacity-40 shrink-0"
            >
              {isUploading ? <Upload size={14} className="animate-pulse" /> : <Send size={14} />}
            </button>
          </div>
        ) : (
          <>
            <div className="relative shrink-0" ref={emojiPickerRef}>
              <button
                type="button"
                onClick={() => setShowEmojiPicker((currentValue) => !currentValue)}
                className="icon-btn h-8 w-8 shrink-0 rounded-xl"
              >
                <Smile size={18} />
              </button>
              {showEmojiPicker && (
                <div className="absolute bottom-full left-0 z-30 mb-2 shadow-soft">
                  <EmojiPicker
                    onEmojiClick={(emojiData) => handleAddEmoji(emojiData.emoji)}
                    lazyLoadEmojis
                    searchPlaceholder="Search emoji..."
                    width={320}
                    height={380}
                  />
                </div>
              )}
            </div>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="icon-btn h-8 w-8 shrink-0 rounded-xl">
              <Paperclip size={18} />
            </button>
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={value}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onBlur={handleBlur}
                placeholder={selectedFile ? "Add a caption..." : "Type a message"}
                rows={1}
                className="scrollbar-none max-h-[120px] min-h-10 w-full resize-none rounded-2xl border border-border/80 bg-surface/95 px-4 py-2.5 text-sm text-text-primary transition-all duration-200 placeholder:text-text-tertiary focus:border-brand-accent focus:bg-surface focus:outline-none focus:ring-4 focus:ring-brand-accent/15 focus:shadow-soft"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                disabled={disabled || isUploading}
              />
            </div>
            {showSendButton ? (
              <button
                type="submit"
                disabled={disabled || isUploading}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors hover:bg-brand-light disabled:opacity-40"
              >
                <Send size={18} />
              </button>
            ) : canRecord ? (
              <button
                type="button"
                onClick={startRecording}
                disabled={disabled || isUploading}
                className="icon-btn h-8 w-8 shrink-0 rounded-xl disabled:opacity-40"
              >
                <Mic size={18} />
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="icon-btn h-8 w-8 shrink-0 rounded-xl disabled:opacity-40"
              >
                <Mic size={18} />
              </button>
            )}
          </>
        )}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="image/*,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/ogg,audio/wav,audio/webm,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain,application/zip,application/x-zip-compressed,application/x-rar-compressed"
          onChange={handleFileSelect}
        />
      </div>
    </div>
  </form>
  );
};

export default ChatInput;
