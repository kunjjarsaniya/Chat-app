import { useState, useRef } from 'react';
import { FileText, Download, Play, Pause } from 'lucide-react';
import ImageLightbox from '../ImageLightbox';

const MessageMedia = ({ message, isOwn, onLoad }) => {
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
    } catch (err) {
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
    <div className="group/media relative rounded-lg overflow-hidden">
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
    <div className="group/media relative rounded-lg overflow-hidden">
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
    const playerBg = isOwn ? 'bg-brand/10 border-brand/20' : 'bg-surface-muted border-border';
    const accentColor = isOwn ? 'accent-brand' : 'accent-brand-accent';
    const textCol = isOwn ? 'text-brand' : 'text-text-primary';

    return (
      <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border ${playerBg} w-[280px] max-w-full`}>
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
        
        <button
          type="button"
          onClick={togglePlay}
          className="w-8 h-8 rounded-full bg-brand flex items-center justify-center shrink-0 hover:bg-brand-light transition-colors text-white"
        >
          {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} className="ml-0.5" fill="currentColor" />}
        </button>

        <div className="flex-1 flex flex-col gap-1 min-w-0">
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.05}
            value={currentTime}
            onChange={(e) => {
              const newTime = parseFloat(e.target.value);
              setCurrentTime(newTime);
              if (audioRef.current) {
                audioRef.current.currentTime = newTime;
              }
            }}
            className={`w-full h-1 rounded-lg appearance-none cursor-pointer ${accentColor}`}
          />
          <div className="flex justify-between items-center text-[10px] text-text-tertiary tabular-nums font-medium font-mono">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSpeedChange}
          className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-black/5 hover:bg-black/10 transition-colors shrink-0 ${textCol}`}
        >
          {playbackRate}x
        </button>
      </div>
    );
  }

  if (type === 'file') {
    const fileName = content || 'Document';
    const ext = fileName.split('.').pop()?.toUpperCase() || 'FILE';
    return (
      <a href={mediaUrl} target="_blank" rel="noopener noreferrer"
        className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-muted/30 transition-colors no-underline">
        <div className="w-10 h-10 rounded-lg bg-brand-soft/30 flex items-center justify-center shrink-0">
          <FileText size={20} className="text-brand" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text-primary truncate">{fileName}</p>
          <p className="text-[11px] text-text-tertiary">{ext}</p>
        </div>
        <Download size={16} className="text-text-secondary shrink-0" />
      </a>
    );
  }

  return null;
};

export default MessageMedia;
