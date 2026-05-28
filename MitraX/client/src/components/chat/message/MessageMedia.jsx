import { useState, useRef } from 'react';
import { FileText, Download, Play, Pause, User } from 'lucide-react';
import ImageLightbox from '../ImageLightbox';

const WAVEFORM_PRESETS = [25, 40, 20, 30, 50, 70, 45, 30, 25, 35, 55, 75, 85, 60, 40, 30, 45, 65, 80, 70, 50, 35, 40, 55, 65, 50, 30, 25, 20, 30, 45, 50, 35, 25, 15];

const MessageMedia = ({ message, isOwn, onLoad, statusIcon }) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const audioRef = useRef(null);

  const { type, mediaUrl, content } = message;

  if (!mediaUrl) return null;

  const handleDownload = async (e, url, filename) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename || 'download';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, '_blank');
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleSpeedChange = () => {
    let nextRate = 1;
    if (playbackRate === 1) nextRate = 1.5;
    else if (playbackRate === 1.5) nextRate = 2;
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  const formatTime = (seconds) => {
    if (isNaN(seconds) || seconds === Infinity) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (type === 'image') return (
    <div className="group/media relative overflow-hidden rounded-xl">
      <img src={mediaUrl} alt={content || 'Image'} loading="lazy"
        className="max-w-full block cursor-pointer hover:brightness-95 transition-all"
        style={{ maxHeight: 280, objectFit: 'cover', width: '100%' }}
        onClick={() => setLightboxOpen(true)}
        onLoad={onLoad} />
      <button
        onClick={(e) => handleDownload(e, mediaUrl, content || 'image.jpg')}
        className="absolute top-2 left-2 p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white opacity-0 group-hover/media:opacity-100 transition-opacity duration-200 shadow-md"
        title="Download image"
      >
        <Download size={16} />
      </button>
      {lightboxOpen && <ImageLightbox src={mediaUrl} alt={content || 'Image'} onClose={() => setLightboxOpen(false)} />}
    </div>
  );

  if (type === 'video') return (
    <div className="group/media relative overflow-hidden rounded-xl">
      <video src={mediaUrl} controls preload="metadata" onLoadedData={onLoad}
        className="max-w-full block" style={{ maxHeight: 280 }}>
        Your browser does not support video.
      </video>
      <button
        onClick={(e) => handleDownload(e, mediaUrl, 'video.mp4')}
        className="absolute top-2 left-2 p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white opacity-0 group-hover/media:opacity-100 transition-opacity duration-200 shadow-md z-10"
        title="Download video"
      >
        <Download size={16} />
      </button>
    </div>
  );

  if (type === 'audio') {
    const durationText = formatTime(duration);
    const timeText = formatTime(currentTime);
    const progressPercent = duration ? (currentTime / duration) * 100 : 0;
    const barsCount = WAVEFORM_PRESETS.length;
    const activeBars = Math.floor((currentTime / (duration || 1)) * barsCount);
    
    const sender = message.senderId;
    const avatarUrl = sender?.avatarUrl;
    const senderName = sender?.name || sender?.username || 'User';

    return (
      <div className="flex w-[320px] max-w-full gap-3 px-3 py-3 select-none text-sm bg-transparent">
        <audio
          ref={audioRef}
          src={mediaUrl}
          preload="metadata"
          onDurationChange={(e) => setDuration(e.target.duration)}
          onLoadedMetadata={(e) => {
            setDuration(e.target.duration);
            onLoad?.();
          }}
          onTimeUpdate={(e) => setCurrentTime(e.target.currentTime)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
            setPlaybackRate(1);
            if (audioRef.current) audioRef.current.playbackRate = 1;
          }}
        />
        
        {/* Left side: Avatar + Mic overlay */}
        <div className="relative shrink-0 w-11 h-11">
          <div className={`w-full h-full rounded-full overflow-hidden flex items-center justify-center border ${isOwn ? 'bg-white/10 border-white/20' : 'bg-surface-muted border-border'}`}>
            {avatarUrl ? (
              <img src={avatarUrl} alt={senderName} className="w-full h-full object-cover" />
            ) : (
              <User size={20} className={isOwn ? 'text-white/60' : 'text-text-secondary'} />
            )}
          </div>
          <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center shadow-sm border ${isOwn ? 'bg-brand-accent border-brand' : 'bg-brand-accent border-surface'}`}>
            <svg viewBox="0 0 24 24" className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
              <line x1="12" x2="12" y1="19" y2="22" />
            </svg>
          </div>
        </div>

        {/* Right side: Audio controls stacked vertically */}
        <div className="flex-1 flex flex-col justify-between min-w-0">
          {/* Top row: Play + Waveform */}
          <div className="flex items-center gap-2.5 h-8">
            <button
              type="button"
              onClick={togglePlay}
              className="flex h-8 w-8 shrink-0 items-center justify-center bg-transparent transition-transform active:scale-90 cursor-pointer"
            >
              {isPlaying ? (
                <Pause size={18} className={isOwn ? 'text-white' : 'text-text-primary'} fill="currentColor" />
              ) : (
                <Play size={18} className={`ml-0.5 ${isOwn ? 'text-white' : 'text-text-primary'}`} fill="currentColor" />
              )}
            </button>

            {/* Custom interactive waveform */}
            <div className="relative flex-1 h-8 flex items-center">
              <div className="flex items-end gap-[2px] w-full h-5 pb-[2px] justify-between">
                {WAVEFORM_PRESETS.map((h, i) => {
                  const isActive = i < activeBars;
                  return (
                    <div
                      key={i}
                      className="w-[2.5px] rounded-full transition-colors duration-75"
                      style={{
                        height: `${h}%`,
                        backgroundColor: isActive
                          ? (isOwn ? '#FFFFFF' : '#12342D')
                          : (isOwn ? 'rgba(255, 255, 255, 0.3)' : 'rgba(18, 52, 45, 0.25)')
                      }}
                    />
                  );
                })}
              </div>

              {/* Playhead indicator dot */}
              {duration > 0 && (
                <div
                  className="absolute w-3 h-3 rounded-full shadow-md pointer-events-none"
                  style={{
                    left: `calc(${progressPercent}% - 6px)`,
                    backgroundColor: isOwn ? '#FFFFFF' : '#12342D',
                    top: 'calc(50% - 6px)'
                  }}
                />
              )}

              {/* Invisible range slider for seeking */}
              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.01}
                value={currentTime}
                onChange={(e) => {
                  const newTime = parseFloat(e.target.value);
                  setCurrentTime(newTime);
                  if (audioRef.current) {
                    audioRef.current.currentTime = newTime;
                  }
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
            </div>

            {/* Speed Multiplier Button */}
            <button
              type="button"
              onClick={handleSpeedChange}
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-black/5 hover:bg-black/10 transition-colors shrink-0 cursor-pointer ${isOwn ? 'text-white' : 'text-text-primary'}`}
            >
              {playbackRate}x
            </button>
          </div>

          {/* Bottom row: Time + Metadata (timestamp & status ticks) */}
          <div className="flex items-center justify-between mt-1 text-[11px]">
            <span className={`font-mono font-medium ${isOwn ? 'text-white/60' : 'text-text-tertiary'}`}>
              {isPlaying ? timeText : durationText}
            </span>

            <div className="flex items-center gap-1 font-sans">
              <span className={isOwn ? 'text-white/60' : 'text-text-tertiary'}>
                {new Date(message.createdAt).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true
                }).toLowerCase()}
              </span>
              {isOwn && <span className="inline-flex items-center">{statusIcon}</span>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'file') {
    const fileName = content || 'Document';
    const ext = fileName.split('.').pop()?.toUpperCase() || 'FILE';
    const formattedTime = new Date(message.createdAt).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).toLowerCase();

    return (
      <div className="flex flex-col w-[280px] max-w-full select-none text-sm bg-transparent">
        <a href={mediaUrl} target="_blank" rel="noopener noreferrer"
          className={`flex items-center gap-3 px-3 pt-3 pb-2 transition-colors no-underline rounded-t-[inherit] ${isOwn ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}>
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isOwn ? 'bg-white/15' : 'bg-brand-soft/50'}`}>
            <FileText size={20} className={isOwn ? 'text-white' : 'text-brand'} />
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium truncate ${isOwn ? 'text-white' : 'text-text-primary'}`}>{fileName}</p>
            <p className={`text-[11px] font-medium ${isOwn ? 'text-white/60' : 'text-text-tertiary'}`}>{ext}</p>
          </div>
          <Download size={16} className={isOwn ? 'text-white/80 shrink-0' : 'text-text-secondary shrink-0'} />
        </a>
        <div className="flex items-center justify-end gap-1 px-3 pb-1.5 text-[10px]">
          <span className={isOwn ? 'text-white/60' : 'text-text-tertiary'}>
            {formattedTime}
          </span>
          {isOwn && <span className="inline-flex items-center">{statusIcon}</span>}
        </div>
      </div>
    );
  }

  return null;
};

export default MessageMedia;
