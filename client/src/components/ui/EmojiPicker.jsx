import { useRef, useEffect } from 'react'


const emojis = [
  '😀', '😂', '🥰', '😎', '🤔', '😢', '😡', '👍', '👎', '👏',
  '🙌', '💪', '🔥', '✨', '⭐', '❤️', '💔', '💯', '🎉', '🎊',
  '🙏', '💀', '🎶', '🌈', '🍕', '☕', '🚀', '👋', '✌️', '🤞',
  '😊', '😍', '🥺', '😅', '😏', '😴', '🤗', '😇', '🤩', '😜',
]

const EmojiPicker = ({ onSelect, onClose }) => {
  const ref = useRef(null)

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose?.()
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [onClose])

  return (
    <div
      ref={ref}
      className="pop-in surface-panel-strong absolute bottom-full left-0 mb-2 grid w-[280px] grid-cols-8 gap-1 rounded-[18px] p-3 shadow-[0_20px_50px_rgb(var(--shadow-color)/0.2)] 3xl:w-[320px] 3xl:gap-1.5 3xl:p-4 4xl:w-[360px] 4xl:gap-2 4xl:p-5"
    >
      {emojis.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onSelect(emoji)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-lg transition-transform duration-100 hover:scale-125 hover:bg-[rgb(var(--surface-2)/0.7)] 3xl:h-9 3xl:w-9 3xl:text-xl 4xl:h-10 4xl:w-10 4xl:text-2xl"
        >
          {emoji}
        </button>
      ))}
    </div>
  )
}

export default EmojiPicker
