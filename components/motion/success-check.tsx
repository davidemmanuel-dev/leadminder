/** Animation 7, success check: a circle pops in and the tick draws itself. */
export function SuccessCheck({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`lm-pop shrink-0 ${className}`}>
      <circle cx="12" cy="12" r="11" className="fill-emerald-500" />
      <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="lm-draw" />
    </svg>
  );
}
