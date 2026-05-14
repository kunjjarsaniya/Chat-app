import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Send, Smile, Paperclip, Mic, X, Upload, Reply, MicOff, Square } from 'lucide-react';

const ChatInput = ({ onSend, onSendMedia, disabled, onTypingStart, onTypingStop, replyTo, onCancelReply }) => {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const [value, setValue] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  }, [value]);

  useEffect(() => {
    if (replyTo) textareaRef.current?.focus();
  }, [replyTo]);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (selectedFile) {
      if (disabled || isUploading) return;
      setIsUploading(true);
      try {
        await onSendMedia(selectedFile, trimmed || '', replyTo?._id || null);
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

  const handleRemoveFile = () => {
    clearFile();
  };

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
        if (recordingDuration > 0.5) {
          setIsUploading(true);
          try {
            await onSendMedia(file, '', replyTo?._id || null);
          } finally {
            setIsUploading(false);
          }
        }
        setRecordingDuration(0);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } catch {
      // Permission denied or unsupported
    }
  }, [onSendMedia, replyTo, recordingDuration]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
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
    setRecordingDuration(0);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }, []);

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

  return (
    <form onSubmit={handleSubmit} className="bg-[#1f2c33] border-t border-gray-700/50">
      {replyTo && (
        <div className="flex items-center gap-2 px-3 py-1.5 bg-[#2a3942] border-l-4 border-[#00a884]">
          <Reply size={14} className="text-[#00a884] shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-[#00a884] truncate">
              {replyTo.senderId?.name || 'Unknown'}
            </p>
            <p className="text-xs text-[#8696a0] truncate">
              {replyTo.type === 'image' ? '📷 Photo' : replyTo.type === 'video' ? '🎬 Video' : replyTo.type === 'audio' ? '🎵 Audio' : replyTo.content || ''}
            </p>
          </div>
          <button type="button" onClick={onCancelReply} className="p-1 text-[#8696a0] hover:text-white shrink-0">
            <X size={16} />
          </button>
        </div>
      )}
      <div className="flex items-end gap-1 p-2">
        {isRecording ? (
          <div className="flex-1 flex items-center gap-3 bg-[#2a3942] rounded-lg px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
              <span className="text-sm text-red-400 font-medium tabular-nums">{formatDuration(recordingDuration)}</span>
            </div>
            <div className="flex-1 h-1 bg-gray-600 rounded-full overflow-hidden">
              <div className="h-full bg-red-500 rounded-full animate-pulse" style={{ width: `${Math.min((recordingDuration / 60) * 100, 100)}%` }} />
            </div>
            <button type="button" onClick={cancelRecording} className="p-1.5 text-[#8696a0] hover:text-red-400 transition-colors shrink-0">
              <X size={18} />
            </button>
            <button type="button" onClick={stopRecording} className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shrink-0">
              <Square size={14} />
            </button>
          </div>
        ) : selectedFile ? (
          <div className="flex-1 flex items-center gap-2 bg-[#2a3942] rounded-lg px-3 py-2">
            {isImage && previewUrl && (
              <img src={previewUrl} alt="" className="w-10 h-10 rounded object-cover shrink-0" />
            )}
            {isVideo && (
              <div className="w-10 h-10 rounded bg-gray-700 flex items-center justify-center shrink-0">
                <Mic size={18} className="text-[#8696a0]" />
              </div>
            )}
            {isAudio && (
              <div className="w-10 h-10 rounded bg-gray-700 flex items-center justify-center shrink-0">
                <Mic size={18} className="text-[#8696a0]" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm text-[#e9edef] truncate">{fileName}</p>
              <p className="text-xs text-[#8696a0]">{fileSize} MB</p>
            </div>
            {isUploading && <Upload size={18} className="text-[#00a884] animate-pulse shrink-0" />}
            <button type="button" onClick={handleRemoveFile} className="p-1 text-[#8696a0] hover:text-white shrink-0">
              <X size={18} />
            </button>
          </div>
        ) : (
          <>
            <button type="button" className="p-2 text-[#8696a0] hover:text-[#e9edef] rounded-full hover:bg-gray-700/50 transition-colors shrink-0">
              <Smile size={22} />
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2 text-[#8696a0] hover:text-[#e9edef] rounded-full hover:bg-gray-700/50 transition-colors shrink-0">
              <Paperclip size={22} />
            </button>
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={value}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onBlur={handleBlur}
                placeholder="Type a message"
                rows={1}
                className="w-full bg-[#2a3942] text-[#e9edef] placeholder:text-[#8696a0] rounded-lg px-3 py-2.5 resize-none focus:outline-none text-sm max-h-[120px]"
                disabled={disabled || isUploading}
              />
            </div>
            {value.trim() ? (
              <button
                type="submit"
                disabled={disabled || isUploading}
                className="p-2.5 bg-[#00a884] text-white rounded-full hover:bg-[#06cf9c] transition-colors disabled:opacity-40 shrink-0"
              >
                <Send size={18} />
              </button>
            ) : (
              canRecord ? (
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={disabled || isUploading}
                  className="p-2.5 text-[#8696a0] hover:text-[#e9edef] rounded-full hover:bg-gray-700/50 transition-colors disabled:opacity-40 shrink-0"
                >
                  <Mic size={22} />
                </button>
              ) : (
                <button type="button" className="p-2 text-[#8696a0] hover:text-[#e9edef] rounded-full hover:bg-gray-700/50 transition-colors shrink-0">
                  <Mic size={22} />
                </button>
              )
            )}
          </>
        )}
        {selectedFile && (
          <button
            type="submit"
            disabled={isUploading}
            className="p-2.5 bg-[#00a884] text-white rounded-full hover:bg-[#06cf9c] transition-colors disabled:opacity-40 shrink-0"
          >
            <Send size={18} />
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/webm,audio/mpeg,audio/ogg,audio/wav"
          className="hidden"
          onChange={handleFileSelect}
        />
      </div>
    </form>
  );
};

export default ChatInput;
