const Skeleton = ({ className = '', circle = false, width, height }) => (
  <div
    className={`animate-pulse rounded-[14px] bg-[rgb(var(--surface-2)/0.6)] ${circle ? 'rounded-full' : ''} ${className}`}
    style={{ width, height }}
  />
)

export const ChatCardSkeleton = () => (
  <div className="flex items-center gap-3 rounded-[20px] border border-[rgb(var(--border-subtle)/0.10)] bg-[rgb(var(--surface-2)/0.46)] px-3 py-3">
    <Skeleton circle width={44} height={44} />
    <div className="flex-1 space-y-2">
      <Skeleton width="60%" height={14} />
      <Skeleton width="40%" height={10} />
    </div>
  </div>
)

export const MessageSkeleton = () => (
  <div className="flex items-end gap-2">
    <Skeleton circle width={32} height={32} />
    <Skeleton width="50%" height={48} className="rounded-[18px]" />
  </div>
)

export default Skeleton
