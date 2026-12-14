/** Placeholder shown for the moment a form waits on request data. */
export function FormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 w-24 rounded bg-slate-800" />
          <div className="h-12 rounded-lg bg-slate-900" />
        </div>
      ))}
      <div className="h-12 rounded-lg bg-slate-800" />
    </div>
  );
}
