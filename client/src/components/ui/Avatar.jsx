import assets from '../../assets/assets'

const sizes = {
  sm: 'h-8 w-8',
  md: 'h-11 w-11',
  lg: 'h-16 w-16',
  xl: 'h-24 w-24',
}

const Avatar = ({ src, alt = '', size = 'md', online, className = '' }) => (
  <div className={`relative inline-flex shrink-0 ${className}`}>
    <img
      src={src || assets.avatar_icon}
      alt={alt}
      className={`${sizes[size] || sizes.md} rounded-full object-cover`}
      onError={(e) => { e.target.onerror = null; e.target.src = assets.avatar_icon }}
    />
    {online !== undefined && (
      <span
        className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[rgb(var(--surface-1))] ${
          online ? 'bg-[rgb(var(--brand-primary))]' : 'bg-[rgb(var(--text-muted))]'
        }`}
      />
    )}
  </div>
)

export default Avatar
