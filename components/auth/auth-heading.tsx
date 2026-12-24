export function AuthHeading({ title, subtitle }: { title: string; subtitle?: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="look-headline">{title}</h1>
      {subtitle && <p className="look-body mt-2 text-ink-2">{subtitle}</p>}
    </div>
  );
}
