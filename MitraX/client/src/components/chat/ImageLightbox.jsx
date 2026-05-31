import { useEffect, useState, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ImageLightbox = ({ mediaList = [], initialIndex = 0, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  // If mediaList is empty, fall back to single item behavior
  const list = mediaList.length > 0 ? mediaList : [];
  const currentMedia = list[currentIndex] || null;

  const handlePrev = useCallback((e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev === 0 ? list.length - 1 : prev - 1));
  }, [list.length]);

  const handleNext = useCallback((e) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev === list.length - 1 ? 0 : prev + 1));
  }, [list.length]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (list.length > 1) {
        if (e.key === 'ArrowLeft') handlePrev();
        if (e.key === 'ArrowRight') handleNext();
      }
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [currentIndex, list.length, handlePrev, handleNext, onClose]);

  const handleDownload = async (e) => {
    e.stopPropagation();
    if (!currentMedia?.mediaUrl) return;
    try {
      const response = await fetch(currentMedia.mediaUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = currentMedia.content || 'media-file';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(currentMedia.mediaUrl, '_blank');
    }
  };

  if (!currentMedia) return null;

  const { mediaUrl, type, createdAt, senderId, content } = currentMedia;
  const senderName = senderId?.name || senderId?.username || 'User';
  const formattedDate = createdAt 
    ? new Date(createdAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }) 
    : '';

  return (
    <div
      className="fixed inset-0 z-[100] bg-surface-charcoal/95 backdrop-blur-md flex items-center justify-center select-none"
      onClick={onClose}
    >
      {/* Header Bar */}
      <header 
        className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-black/50 to-transparent flex items-center justify-between px-6 z-20 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-semibold text-white/60">
            {list.length > 1 ? `${currentIndex + 1} of ${list.length}` : 'Media Preview'}
          </span>
          <span className="text-sm font-bold truncate max-w-xs sm:max-w-md">
            {content || `Sent by ${senderName}`}
          </span>
          {formattedDate && (
            <span className="text-[10px] text-white/50 font-medium">
              {formattedDate}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-all cursor-pointer"
            title="Download file"
          >
            <Download size={20} />
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-all cursor-pointer"
            title="Close"
          >
            <X size={20} />
          </button>
        </div>
      </header>

      {/* Nav Chevrons (if list has more than 1 item) */}
      {list.length > 1 && (
        <>
          <button
            onClick={handlePrev}
            className="absolute left-4 p-3 rounded-full bg-black/30 hover:bg-black/55 text-white/80 hover:text-white hover:scale-105 transition-all z-20 cursor-pointer"
            title="Previous"
          >
            <ChevronLeft size={24} />
          </button>
          <button
            onClick={handleNext}
            className="absolute right-4 p-3 rounded-full bg-black/30 hover:bg-black/55 text-white/80 hover:text-white hover:scale-105 transition-all z-20 cursor-pointer"
            title="Next"
          >
            <ChevronRight size={24} />
          </button>
        </>
      )}

      {/* Main Media Carousel Area */}
      <div 
        className="w-full max-w-[90vw] max-h-[85vh] flex items-center justify-center z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeInOut' }}
            className="w-full h-full flex items-center justify-center"
          >
            {type === 'video' ? (
              <video
                src={mediaUrl}
                controls
                autoPlay
                className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl"
              />
            ) : (
              <img
                src={mediaUrl}
                alt={content || 'Preview image'}
                className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl"
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ImageLightbox;
