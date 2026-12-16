import Link from "next/link";
import { X } from "lucide-react";
import { Button, cn } from "@stackshop/ui";
import { ProductCard } from "@/components/catalog/product-card";
import {
  MAX_SEARCH_PAGE,
  SEARCH_SORTS,
  searchHref,
  type SearchResult,
  type SearchState,
} from "@/lib/search-state";

const ring = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** A link to the same search with some of it changed. Any change goes back to page 1. */
function hrefWith(state: SearchState, change: Partial<SearchState>): string {
  return searchHref({ ...state, page: 1, ...change });
}

function FacetLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <li>
      <Link
        href={href}
        className={cn(
          "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent",
          ring,
          active && "bg-accent font-medium",
        )}
      >
        <span
          aria-hidden="true"
          className={cn("size-4 shrink-0 rounded border", active && "border-primary bg-primary")}
        />
        {label}
      </Link>
    </li>
  );
}

function Filters({ state, result }: { state: SearchState; result: SearchResult }) {
  const counted = result.facets?.brands ?? [];
  // A selected brand stays listed even when the other filters leave it with no products.
  const missing = state.brands.filter((b) => !counted.some((f) => f.value === b));
  const brands = [...counted, ...missing.map((value) => ({ value, count: 0 }))];
  const ratings = (result.facets?.rating ?? [])
    .filter((r) => (r.count ?? 0) > 0 || r.from === state.rating)
    .sort((a, b) => (b.from ?? 0) - (a.from ?? 0));
  const input = cn("h-9 w-full rounded-md border bg-background px-2 text-sm", ring);

  return (
    <div className="flex flex-col gap-6">
      {brands.length > 0 && (
        <section>
          <h2 className="mb-1 text-sm font-semibold">Brand</h2>
          <ul>
            {brands.map((b) => {
              const value = b.value ?? "";
              const active = state.brands.includes(value);
              return (
                <FacetLink
                  key={value}
                  active={active}
                  label={`${value} (${b.count})`}
                  href={hrefWith(state, {
                    brands: active
                      ? state.brands.filter((x) => x !== value)
                      : [...state.brands, value],
                  })}
                />
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold">Price</h2>
        {/* A plain GET form: works without JavaScript and keeps the other filters. */}
        <form action="/search" className="flex flex-col gap-2">
          {state.q && <input type="hidden" name="q" value={state.q} />}
          {state.category && <input type="hidden" name="category" value={state.category} />}
          {state.brands.map((b) => (
            <input key={b} type="hidden" name="brand" value={b} />
          ))}
          {state.rating !== undefined && <input type="hidden" name="rating" value={state.rating} />}
          {state.sort !== "relevance" && <input type="hidden" name="sort" value={state.sort} />}
          <div className="flex items-center gap-2">
            <input
              key={`min-${state.minPrice ?? ""}`}
              className={input}
              type="number"
              name="minPrice"
              min={0}
              step="any"
              placeholder="Min"
              aria-label="Minimum price"
              defaultValue={state.minPrice}
            />
            <span aria-hidden="true" className="text-muted-foreground">
              –
            </span>
            <input
              key={`max-${state.maxPrice ?? ""}`}
              className={input}
              type="number"
              name="maxPrice"
              min={0}
              step="any"
              placeholder="Max"
              aria-label="Maximum price"
              defaultValue={state.maxPrice}
            />
          </div>
          <Button type="submit" variant="outline" size="sm">
            Apply
          </Button>
        </form>
      </section>

      {ratings.length > 0 && (
        <section>
          <h2 className="mb-1 text-sm font-semibold">Rating</h2>
          <ul>
            {ratings.map((r) => (
              <FacetLink
                key={r.from}
                active={state.rating === r.from}
                label={`${r.from} stars and up (${r.count})`}
                href={hrefWith(state, { rating: state.rating === r.from ? undefined : r.from })}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function chips(state: SearchState) {
  const list: { label: string; href: string }[] = [];
  if (state.category)
    list.push({ label: state.category, href: hrefWith(state, { category: undefined }) });
  for (const brand of state.brands)
    list.push({
      label: brand,
      href: hrefWith(state, { brands: state.brands.filter((b) => b !== brand) }),
    });
  if (state.minPrice !== undefined || state.maxPrice !== undefined)
    list.push({
      label:
        state.maxPrice === undefined
          ? `From ${state.minPrice}`
          : state.minPrice === undefined
            ? `Up to ${state.maxPrice}`
            : `${state.minPrice} – ${state.maxPrice}`,
      href: hrefWith(state, { minPrice: undefined, maxPrice: undefined }),
    });
  if (state.rating !== undefined)
    list.push({
      label: `${state.rating} stars and up`,
      href: hrefWith(state, { rating: undefined }),
    });
  return list;
}

export function SearchResults({ state, result }: { state: SearchState; result: SearchResult }) {
  const items = result.items ?? [];
  const total = Number(result.total ?? 0);
  const pages = Math.min(Math.ceil(total / (result.pageSize || 24)), MAX_SEARCH_PAGE);
  const active = chips(state);
  const pageLink = cn("rounded-md border px-3 py-1.5 text-sm hover:bg-accent", ring);
  const off = cn(pageLink, "pointer-events-none opacity-50");

  return (
    <div className="lg:grid lg:grid-cols-[14rem_1fr] lg:gap-8">
      <aside aria-label="Filters" className="hidden lg:block">
        <Filters state={state} result={result} />
      </aside>

      <div>
        <details className="mb-4 rounded-lg border p-3 lg:hidden">
          <summary className={cn("cursor-pointer rounded-md text-sm font-medium", ring)}>
            Filters{active.length > 0 ? ` (${active.length})` : ""}
          </summary>
          <div className="mt-4">
            <Filters state={state} result={result} />
          </div>
        </details>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {total} product{total === 1 ? "" : "s"}
          </p>
          <nav aria-label="Sort products" className="flex flex-wrap items-center gap-2 text-sm">
            {SEARCH_SORTS.map((s) => (
              <Link
                key={s.value}
                href={hrefWith(state, { sort: s.value })}
                aria-current={s.value === state.sort ? "true" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1",
                  ring,
                  s.value === state.sort
                    ? "border-primary bg-primary text-primary-foreground"
                    : "hover:bg-accent",
                )}
              >
                {s.label}
              </Link>
            ))}
          </nav>
        </div>

        {active.length > 0 && (
          <ul aria-label="Active filters" className="mt-4 flex flex-wrap items-center gap-2">
            {active.map((c) => (
              <li key={c.label}>
                <Link
                  href={c.href}
                  aria-label={`Remove filter ${c.label}`}
                  className={cn(
                    "flex items-center gap-1 rounded-full bg-secondary py-1 pr-2 pl-3 text-xs",
                    ring,
                  )}
                >
                  {c.label}
                  <X className="size-3" aria-hidden="true" />
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={searchHref({ q: state.q, brands: [], sort: state.sort, page: 1 })}
                className={cn("rounded-md text-xs underline", ring)}
              >
                Clear all
              </Link>
            </li>
          </ul>
        )}

        {items.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed p-10 text-center">
            <p className="font-medium">
              {state.q ? `No products found for “${state.q}”.` : "No products found."}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {result.suggestion ? (
                <>
                  Did you mean{" "}
                  <Link
                    href={hrefWith(state, { q: result.suggestion })}
                    className="font-medium text-foreground underline"
                  >
                    {result.suggestion}
                  </Link>
                  ?
                </>
              ) : (
                "Try another word or remove some filters."
              )}
            </p>
          </div>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
            {items.map((p) => (
              <li key={p.id}>
                <ProductCard
                  product={{
                    id: p.id,
                    slug: p.slug,
                    name: p.name,
                    brandName: p.brandName,
                    imageUrl: p.imageUrl,
                    price: p.price ?? undefined,
                    currency: p.currency,
                    ratingAverage: p.ratingAvg,
                    ratingCount: p.ratingCount,
                  }}
                />
              </li>
            ))}
          </ul>
        )}

        {pages > 1 && (
          <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-3">
            {state.page > 1 ? (
              <Link
                rel="prev"
                href={searchHref({ ...state, page: state.page - 1 })}
                className={pageLink}
              >
                Previous
              </Link>
            ) : (
              <span className={off} aria-disabled="true">
                Previous
              </span>
            )}
            <span className="text-sm text-muted-foreground">
              Page {state.page} of {pages}
            </span>
            {state.page < pages ? (
              <Link
                rel="next"
                href={searchHref({ ...state, page: state.page + 1 })}
                className={pageLink}
              >
                Next
              </Link>
            ) : (
              <span className={off} aria-disabled="true">
                Next
              </span>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
