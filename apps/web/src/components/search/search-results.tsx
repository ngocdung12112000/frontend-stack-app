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

/** An attribute of the category being browsed that shoppers may filter by. */
export type AttributeFilter = { key: string; label: string; type: string; unit?: string | null };

/** A link to the same search with some of it changed. Any change goes back to page 1. */
type HrefWith = (change: Partial<SearchState>) => string;

function valueLabel(attribute: AttributeFilter | undefined, value: string): string {
  if (attribute?.type === "bool") return value === "true" ? "Yes" : "No";
  return attribute?.unit ? `${value} ${attribute.unit}` : value;
}

function toggleAttribute(state: SearchState, key: string, value: string) {
  const { [key]: selected = [], ...others } = state.attributes ?? {};
  const next = selected.includes(value)
    ? selected.filter((v) => v !== value)
    : [...selected, value];
  const attributes = next.length > 0 ? { ...others, [key]: next } : others;
  return Object.keys(attributes).length > 0 ? attributes : undefined;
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

type ListingProps = {
  state: SearchState;
  result: SearchResult;
  basePath: string;
  attributes: AttributeFilter[];
  hrefWith: HrefWith;
};

function Filters({ state, result, basePath, attributes, hrefWith }: ListingProps) {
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
      <section>
        <h2 className="mb-1 text-sm font-semibold">Availability</h2>
        <ul>
          <FacetLink
            active={!!state.inStock}
            label="In stock only"
            href={hrefWith({ inStock: state.inStock ? undefined : true })}
          />
        </ul>
      </section>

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
                  href={hrefWith({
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
        <form action={basePath} className="flex flex-col gap-2">
          {state.q && <input type="hidden" name="q" value={state.q} />}
          {state.category && basePath === "/search" && (
            <input type="hidden" name="category" value={state.category} />
          )}
          {Object.entries(state.attributes ?? {}).flatMap(([key, values]) =>
            values.map((v) => (
              <input key={`${key}-${v}`} type="hidden" name={`attr.${key}`} value={v} />
            )),
          )}
          {state.brands.map((b) => (
            <input key={b} type="hidden" name="brand" value={b} />
          ))}
          {state.rating !== undefined && <input type="hidden" name="rating" value={state.rating} />}
          {state.sort !== "relevance" && <input type="hidden" name="sort" value={state.sort} />}
          {state.inStock && <input type="hidden" name="inStock" value="true" />}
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

      {attributes.map((attribute) => {
        const found = result.facets?.attributes?.[attribute.key] ?? [];
        const selected = state.attributes?.[attribute.key] ?? [];
        // Like brands: a selected value stays listed even when nothing matches it any more.
        const values = [
          ...found,
          ...selected
            .filter((v) => !found.some((f) => f.value === v))
            .map((value) => ({ value, count: 0 })),
        ];
        if (values.length === 0) return null;
        return (
          <section key={attribute.key}>
            <h2 className="mb-1 text-sm font-semibold">{attribute.label}</h2>
            <ul>
              {values.map((v) => {
                const value = v.value ?? "";
                return (
                  <FacetLink
                    key={value}
                    active={selected.includes(value)}
                    label={`${valueLabel(attribute, value)} (${v.count})`}
                    href={hrefWith({ attributes: toggleAttribute(state, attribute.key, value) })}
                  />
                );
              })}
            </ul>
          </section>
        );
      })}

      {ratings.length > 0 && (
        <section>
          <h2 className="mb-1 text-sm font-semibold">Rating</h2>
          <ul>
            {ratings.map((r) => (
              <FacetLink
                key={r.from}
                active={state.rating === r.from}
                label={`${r.from} stars and up (${r.count})`}
                href={hrefWith({ rating: state.rating === r.from ? undefined : r.from })}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function chips({ state, basePath, attributes, hrefWith }: ListingProps) {
  const list: { label: string; href: string }[] = [];
  if (state.category && basePath === "/search")
    list.push({ label: state.category, href: hrefWith({ category: undefined }) });
  if (state.inStock) list.push({ label: "In stock", href: hrefWith({ inStock: undefined }) });
  for (const brand of state.brands)
    list.push({
      label: brand,
      href: hrefWith({ brands: state.brands.filter((b) => b !== brand) }),
    });
  if (state.minPrice !== undefined || state.maxPrice !== undefined)
    list.push({
      label:
        state.maxPrice === undefined
          ? `From ${state.minPrice}`
          : state.minPrice === undefined
            ? `Up to ${state.maxPrice}`
            : `${state.minPrice} – ${state.maxPrice}`,
      href: hrefWith({ minPrice: undefined, maxPrice: undefined }),
    });
  if (state.rating !== undefined)
    list.push({
      label: `${state.rating} stars and up`,
      href: hrefWith({ rating: undefined }),
    });
  for (const [key, values] of Object.entries(state.attributes ?? {})) {
    const attribute = attributes.find((a) => a.key === key);
    for (const value of values)
      list.push({
        label: `${attribute?.label ?? key}: ${valueLabel(attribute, value)}`,
        href: hrefWith({ attributes: toggleAttribute(state, key, value) }),
      });
  }
  return list;
}

/** Filters, sort, products and paging: shared by /search and the category pages (F04 section 5). */
export function SearchResults({
  state,
  result,
  basePath = "/search",
  attributes = [],
  popular = [],
  emptyMessage,
}: {
  state: SearchState;
  result: SearchResult;
  basePath?: string;
  attributes?: AttributeFilter[];
  popular?: string[];
  /** Shown instead of the default when there is nothing to list and no filter is on. */
  emptyMessage?: string;
}) {
  const hrefWith: HrefWith = (change) => searchHref({ ...state, page: 1, ...change }, basePath);
  const listing = { state, result, basePath, attributes, hrefWith };
  // Without words there is nothing to be relevant to: the API lists newest first.
  const sorts = state.q ? SEARCH_SORTS : SEARCH_SORTS.filter((s) => s.value !== "relevance");
  const sort = !state.q && state.sort === "relevance" ? "newest" : state.sort;
  const items = result.items ?? [];
  const total = Number(result.total ?? 0);
  const pages = Math.min(Math.ceil(total / (result.pageSize || 24)), MAX_SEARCH_PAGE);
  const active = chips(listing);
  const pageLink = cn("rounded-md border px-3 py-1.5 text-sm hover:bg-accent", ring);
  const off = cn(pageLink, "pointer-events-none opacity-50");

  return (
    <div className="lg:grid lg:grid-cols-[14rem_1fr] lg:gap-8">
      <aside aria-label="Filters" className="hidden lg:block">
        <Filters {...listing} />
      </aside>

      <div>
        <details className="mb-4 rounded-lg border p-3 lg:hidden">
          <summary className={cn("cursor-pointer rounded-md text-sm font-medium", ring)}>
            Filters{active.length > 0 ? ` (${active.length})` : ""}
          </summary>
          <div className="mt-4">
            <Filters {...listing} />
          </div>
        </details>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {total} product{total === 1 ? "" : "s"}
          </p>
          <nav aria-label="Sort products" className="flex flex-wrap items-center gap-2 text-sm">
            {sorts.map((s) => (
              <Link
                key={s.value}
                href={hrefWith({ sort: s.value })}
                aria-current={s.value === sort ? "true" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1",
                  ring,
                  s.value === sort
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
                href={searchHref({ q: state.q, brands: [], sort: state.sort, page: 1 }, basePath)}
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
              {state.q
                ? `No products found for “${state.q}”.`
                : (active.length === 0 && emptyMessage) || "No products found."}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {result.suggestion ? (
                <>
                  Did you mean{" "}
                  <Link
                    href={hrefWith({ q: result.suggestion })}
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
            {popular.length > 0 && (
              <div className="mt-6">
                <p className="text-sm font-medium">Popular searches</p>
                <ul className="mt-2 flex flex-wrap justify-center gap-2">
                  {popular.map((q) => (
                    <li key={q}>
                      <Link
                        href={searchHref({ q, brands: [], sort: "relevance", page: 1 })}
                        className={cn(
                          "rounded-full border px-3 py-1 text-sm hover:bg-accent",
                          ring,
                        )}
                      >
                        {q}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
                href={searchHref({ ...state, page: state.page - 1 }, basePath)}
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
                href={searchHref({ ...state, page: state.page + 1 }, basePath)}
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
