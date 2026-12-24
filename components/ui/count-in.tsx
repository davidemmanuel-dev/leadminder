/**
 * A headline amount whose characters rise in one after another (CSS: .count-in).
 * Screen readers hear the whole amount once; the moving characters are hidden
 * from them. Reduced motion shows it at once.
 */
export function CountIn({ value }: { value: string }) {
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="count-in">
        {Array.from(value).map((char, i) => (
          <span key={i} style={{ "--i": i } as React.CSSProperties}>
            {char === " " ? "\u00a0" : char}
          </span>
        ))}
      </span>
    </>
  );
}
