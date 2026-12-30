import Link from 'next/link';

interface DirectoryPaginationProps {
  page: number;
  pageCount: number;
}

const pageHref = (page: number) => (page === 1 ? '/agents' : `/agents/page/${page}`);

/** First, last, neighbours and every tenth page, so deep pages stay a few clicks away. */
function visiblePages(page: number, pageCount: number): number[] {
  return Array.from({ length: pageCount }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pageCount || Math.abs(n - page) <= 2 || n % 10 === 0
  );
}

const linkClass =
  'min-w-9 px-3 py-2 rounded-md border border-white/[0.08] bg-[#111113] text-center text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors';

export default function DirectoryPagination({ page, pageCount }: DirectoryPaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Directory pages" className="flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link href={pageHref(page - 1)} rel="prev" className={linkClass}>
          Previous
        </Link>
      )}
      {visiblePages(page, pageCount).map((n) =>
        n === page ? (
          <span
            key={n}
            aria-current="page"
            className="min-w-9 px-3 py-2 rounded-md bg-white text-center text-sm font-medium text-black"
          >
            {n}
          </span>
        ) : (
          <Link key={n} href={pageHref(n)} aria-label={`Page ${n}`} className={linkClass}>
            {n}
          </Link>
        )
      )}
      {page < pageCount && (
        <Link href={pageHref(page + 1)} rel="next" className={linkClass}>
          Next
        </Link>
      )}
    </nav>
  );
}
