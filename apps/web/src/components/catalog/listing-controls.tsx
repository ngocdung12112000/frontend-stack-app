import Link from "next/link";
import { cn } from "@stackshop/ui";
import { PRODUCT_SORTS, type ProductSort } from "@/lib/catalog";

/** Builds a listing URL; listing state lives in the URL so it can be bookmarked (default values are omitted). */
export function listingHref(
  basePath: string,
  params: { sort?: ProductSort; page?: number },
): string {
  const qs = new URLSearchParams();
  if (params.sort && params.sort !== "newest") qs.set("sort", params.sort);
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const s = qs.toString();
  return s ? `${basePath}?${s}` : basePath;
}

export function SortLinks({ basePath, sort }: { basePath: string; sort: ProductSort }) {
  return (
    <nav aria-label="Sort products" className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">Sort by</span>
      {PRODUCT_SORTS.map((s) => (
        <Link
          key={s.value}
          href={listingHref(basePath, { sort: s.value })}
          aria-current={s.value === sort ? "true" : undefined}
          className={cn(
            "rounded-full border px-3 py-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            s.value === sort
              ? "border-primary bg-primary text-primary-foreground"
              : "hover:bg-accent",
          )}
        >
          {s.label}
        </Link>
      ))}
    </nav>
  );
}

export function Pagination({
  basePath,
  sort,
  page,
  pageSize,
  totalCount,
}: {
  basePath: string;
  sort: ProductSort;
  page: number;
  pageSize: number;
  totalCount: number;
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  if (totalPages <= 1) return null;
  const linkClass =
    "rounded-md border px-3 py-1.5 text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50";
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-3">
      {page > 1 ? (
        <Link
          rel="prev"
          href={listingHref(basePath, { sort, page: page - 1 })}
          className={linkClass}
        >
          Previous
        </Link>
      ) : (
        <span className={cn(linkClass, "pointer-events-none opacity-50")} aria-disabled="true">
          Previous
        </span>
      )}
      <span className="text-sm text-muted-foreground" aria-live="polite">
        Page {page} of {totalPages}
      </span>
      {page < totalPages ? (
        <Link
          rel="next"
          href={listingHref(basePath, { sort, page: page + 1 })}
          className={linkClass}
        >
          Next
        </Link>
      ) : (
        <span className={cn(linkClass, "pointer-events-none opacity-50")} aria-disabled="true">
          Next
        </span>
      )}
    </nav>
  );
}
