/**
 * Animation 19, "learn more" hover: a chevron that grows a shaft and moves on
 * when the link or button around it is hovered or focused.
 */
export function ArrowIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`lm-arrow ${className}`}>
      <path d="M3 8h9" className="lm-arrow-shaft" />
      <path d="M8 4l4 4-4 4" className="lm-arrow-head" />
    </svg>
  );
}
