const Badge = ({ count, dot = false, className = '' }) => {
  if (!count && !dot) return null

  if (dot) {
    return (
      <span className={`inline-flex h-2.5 w-2.5 rounded-full bg-[rgb(var(--brand-primary))] ${className}`} />
    )
  }

  return (
    <span
      className={`unread-badge ${className}`}
    >
      {count > 99 ? '99+' : count}
    </span>
  )
}

export default Badge
