export function AuthHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="text-center">
      <h1 className="title-sub">{title}</h1>
      {subtitle && <p className="mt-2 text-sm text-ink-2">{subtitle}</p>}
    </div>
  );
}
