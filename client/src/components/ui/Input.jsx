const Input = ({ label, icon, className = '', ...props }) => (
  <div className={`rounded-[18px] border border-[rgb(var(--border-subtle)/0.12)] bg-[rgb(var(--surface-2)/0.35)] ${className}`}>
    {label && (
      <p className="px-3 pt-3 text-xs uppercase tracking-[0.16em] text-[rgb(var(--text-muted))]">
        {label}
      </p>
    )}
    <div className="flex items-center gap-3 px-3 py-3">
      {icon && <span className="shrink-0 opacity-60">{icon}</span>}
      <input
        className="min-w-0 flex-1 bg-transparent text-sm text-[rgb(var(--text-primary))] outline-none placeholder:text-[rgb(var(--text-muted))]"
        {...props}
      />
    </div>
  </div>
)

export default Input
