import Link from "next/link";

/** Previous and next, for lists longer than one page. */
export function Pager({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between">
      {page > 1 ? (
        <Link href={href(page - 1)} className="btn btn-text">
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="small num text-ink-2">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className="btn btn-text">
          Next
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
