/** Placeholder shown for the moment a form waits on request data. */
export function FormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="animate-soft-pulse space-y-5" role="status" aria-label="Loading">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 w-24 rounded-full bg-soft" />
          <div className="h-12 rounded-xl bg-soft" />
        </div>
      ))}
      <div className="h-[50px] rounded-full bg-soft" />
    </div>
  );
}
