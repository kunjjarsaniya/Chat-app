import { useState, useEffect, useRef, useCallback } from 'react'

const StatusViewer = ({ statuses, initialIndex, isMine, onClose, onDelete, api }) => {

    const [currentIndex, setCurrentIndex] = useState(initialIndex || 0)
    const [progress, setProgress] = useState(0)
    const timerRef = useRef(null)
    const touchStartX = useRef(0)

    const current = statuses[currentIndex]

    const markViewed = useCallback(async (statusId) => {
        if (!isMine && statusId) {
            try { 
                await api.post(`/status/view/${statusId}`) 
            } catch (err) {
                console.error("Error marking status as viewed:", err)
            }
        }
    }, [isMine, api])

    useEffect(() => {
        markViewed(current?._id)
    }, [current?._id, markViewed])

    useEffect(() => {
        setProgress(0)
        const duration = 5000
        const interval = 50
        const step = (interval / duration) * 100

        timerRef.current = setInterval(() => {
            setProgress((prev) => {
                const next = prev + step
                if (next >= 100) {
                    clearInterval(timerRef.current)
                    if (currentIndex < statuses.length - 1) {
                        setCurrentIndex((i) => i + 1)
                    } else {
                        onClose?.()
                    }
                    return 100
                }
                return next
            })
        }, interval)

        return () => clearInterval(timerRef.current)
    }, [currentIndex, statuses.length, onClose])

    const handlePrev = useCallback(() => {
        if (currentIndex > 0) {
            clearInterval(timerRef.current)
            setCurrentIndex((i) => i - 1)
        }
    }, [currentIndex])

    const handleNext = useCallback(() => {
        clearInterval(timerRef.current)
        if (currentIndex < statuses.length - 1) {
            setCurrentIndex((i) => i + 1)
        } else {
            onClose?.()
        }
    }, [currentIndex, statuses.length, onClose])

    const handleTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX
    }

    const handleTouchEnd = (e) => {
        const diff = e.changedTouches[0].clientX - touchStartX.current
        if (Math.abs(diff) > 50) {
            if (diff > 0) handlePrev()
            else handleNext()
        }
    }

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.()
            if (e.key === 'ArrowRight') handleNext()
            if (e.key === 'ArrowLeft') handlePrev()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleNext, handlePrev, onClose])

    return (
        <div
            className='fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md'
            onClick={(e) => { if (e.target === e.currentTarget) onClose?.() }}
        >
            <div
                className='relative w-full max-w-md aspect-[9/16] max-h-[85vh] rounded-[28px] overflow-hidden bg-black shadow-[0_32px_80px_rgb(0_0_0/0.6)]'
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
            >
                {/* Progress bars */}
                <div className='absolute top-3 left-3 right-3 z-20 flex gap-1'>
                    {statuses.map((_, i) => (
                        <div key={i} className='flex-1 h-0.5 rounded-full bg-white/30 overflow-hidden'>
                            <div
                                className='h-full rounded-full bg-white transition-all duration-75'
                                style={{
                                    width: i < currentIndex ? '100%' : i === currentIndex ? `${progress}%` : '0%',
                                }}
                            />
                        </div>
                    ))}
                </div>

                {/* Header */}
                <div className='absolute top-6 left-0 right-0 z-20 flex items-center gap-3 px-4'>
                    <img
                        src={current?.userId?.profilePic || ''}
                        alt=''
                        className='h-8 w-8 rounded-full object-cover ring-2 ring-white/20'
                    />
                    <div className='min-w-0 flex-1'>
                        <p className='text-sm font-semibold text-white truncate'>
                            {current?.userId?.fullName || 'Unknown'}
                        </p>
                        <p className='text-[10px] text-white/60'>
                            {new Date(current?.createdAt).toLocaleString('in-IN', { hour: '2-digit', minute: '2-digit', hour12: false })}
                        </p>
                    </div>
                    {isMine && (
                        <button
                            onClick={() => { onDelete(current._id); onClose?.() }}
                            className='text-white/60 hover:text-red-400 transition-colors'
                            title='Delete'
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                            </svg>
                        </button>
                    )}
                    <button onClick={onClose} className='text-white/60 hover:text-white transition-colors'>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* Media */}
                {current?.media && (
                    <img
                        src={current.media}
                        alt=''
                        className='h-full w-full object-cover'
                        draggable={false}
                    />
                )}

                {/* Text overlay */}
                {current?.text && (
                    <div className='absolute bottom-8 left-4 right-4 z-20'>
                        <p className='text-white text-base font-medium text-center drop-shadow-lg'>
                            {current.text}
                        </p>
                    </div>
                )}

                {/* Viewers count for my status */}
                {isMine && current?.viewers?.length > 0 && (
                    <div className='absolute bottom-4 left-4 right-4 z-20 flex items-center justify-center gap-1'>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white/50" strokeWidth="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                        </svg>
                        <span className='text-[10px] text-white/50'>{current.viewers.length} viewed</span>
                    </div>
                )}

                {/* Tap zones */}
                <div className='absolute inset-0 z-10 flex'>
                    <div className='w-1/3 h-full' onClick={handlePrev} />
                    <div className='w-1/3 h-full' />
                    <div className='w-1/3 h-full' onClick={handleNext} />
                </div>
            </div>
        </div>
    )
}

export default StatusViewer
