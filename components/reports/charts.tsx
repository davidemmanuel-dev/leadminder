/**
 * Plain black-and-white charts. Each one is drawn for the eye and backed by a real table for
 * screen readers, so the numbers are never only in the picture.
 */

type Bar = { label: string; value: number; current?: boolean };

/** Bars standing up, one per month; the last one (the period's month) is darkest. */
export function ColumnChart({ title, bars }: { title: string; bars: Bar[] }) {
  const most = Math.max(1, ...bars.map((bar) => bar.value));
  return (
    <figure>
      <div aria-hidden="true" className="flex h-44 items-end gap-2 sm:gap-3">
        {bars.map((bar) => (
          <div key={bar.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
            <span className="num text-sm font-bold text-ink">{bar.value}</span>
            <span
              className="w-full max-w-14 rounded-t-[8px]"
              style={{ height: `${Math.max(bar.value ? 6 : 2, (bar.value / most) * 100)}%`, background: bar.current ? "var(--ink)" : "var(--line-strong)" }}
            />
            <span className="small text-ink-2">{bar.label}</span>
          </div>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Count</th>
          </tr>
        </thead>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.label}>
              <th scope="row">{bar.label}</th>
              <td>{bar.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Bars lying down, biggest first, with the name and the count on each. */
export function BarList({ title, bars, valueLabel }: { title: string; bars: Bar[]; valueLabel: string }) {
  const most = Math.max(1, ...bars.map((bar) => bar.value));
  return (
    <figure>
      <ul aria-hidden="true" className="flex flex-col gap-3">
        {bars.map((bar, index) => (
          <li key={bar.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate font-semibold">{bar.label}</span>
              <span className="num text-ink-2">{bar.value}</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-soft">
              <div className="h-full rounded-full" style={{ width: `${(bar.value / most) * 100}%`, background: index === 0 ? "var(--ink)" : "var(--ink-3)" }} />
            </div>
          </li>
        ))}
      </ul>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Source</th>
            <th scope="col">{valueLabel}</th>
          </tr>
        </thead>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.label}>
              <th scope="row">{bar.label}</th>
              <td>{bar.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
