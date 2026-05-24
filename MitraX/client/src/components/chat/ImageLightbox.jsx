import { useEffect } from 'react';
import { X } from 'lucide-react';

const ImageLightbox = ({ src, alt, onClose, type = 'image' }) => {
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full hover:bg-white/10 transition-colors z-10"
      >
        <X size={24} />
      </button>
      {type === 'video' ? (
        <video
          src={src}
          controls
          autoPlay
          className="max-w-[95vw] max-h-[95vh] object-contain outline-none"
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <img
          src={src}
          alt={alt}
          className="max-w-[95vw] max-h-[95vh] object-contain"
          onClick={(e) => e.stopPropagation()}
        />
      )}
    </div>
  );
};

export default ImageLightbox;

