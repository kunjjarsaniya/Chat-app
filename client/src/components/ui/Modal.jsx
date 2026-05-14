import { useEffect } from 'react'

const Modal = ({ open, onClose, title, children, className = '' }) => {
  useEffect(() => {
    if (!open) return
    const handleEsc = (e) => { if (e.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.() }}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className={`pop-in surface-panel-strong relative w-full max-w-md rounded-[24px] p-6 ${className}`}
      >
        {title && (
          <div className="mb-4 flex items-center justify-between">
            <h3 className="heading-font text-xl font-semibold text-[rgb(var(--text-primary))]">
              {title}
            </h3>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[rgb(var(--surface-2)/0.7)] text-[rgb(var(--text-muted))] transition-colors hover:text-[rgb(var(--text-primary))]"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  )
}

export default Modal
