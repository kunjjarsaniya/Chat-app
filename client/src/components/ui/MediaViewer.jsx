const MediaViewer = ({ src, type = 'image', onClose }) => {
  if (!src) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.() }}
    >
      <button
        onClick={onClose}
        className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>

      {type === 'image' ? (
        <img
          src={src}
          alt=""
          className="pop-in max-h-[90vh] max-w-[90vw] rounded-[20px] object-contain shadow-[0_40px_80px_rgb(0_0_0/0.4)]"
        />
      ) : (
        <video
          src={src}
          controls
          className="pop-in max-h-[90vh] max-w-[90vw] rounded-[20px] shadow-[0_40px_80px_rgb(0_0_0/0.4)]"
        />
      )}

      <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-3">
        <a
          href={src}
          download
          className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm text-white backdrop-blur-md transition-colors hover:bg-white/20"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download
        </a>
      </div>
    </div>
  )
}

export default MediaViewer
