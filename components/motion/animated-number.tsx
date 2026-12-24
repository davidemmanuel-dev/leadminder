/**
 * Animation 2, number pop-in: each character of a figure (e.g. "₦1,725,000.50")
 * rises in a moment after the one before. Screen readers hear the whole value
 * once; the animated characters are hidden from them.
 */
export function AnimatedNumber({ value }: { value: string }) {
  return (
    <span key={value} className="inline-flex">
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex">
        {Array.from(value).map((char, i) => (
          <span key={i} className="lm-digit" style={{ "--i": i } as React.CSSProperties}>
            {char === " " ? " " : char}
          </span>
        ))}
      </span>
    </span>
  );
}
