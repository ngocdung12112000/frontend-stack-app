import type { SearchComponents } from "@ngocdung12112000/api-client";

export type SearchResult = SearchComponents["schemas"]["ProductSearchResult"];
export type AutocompleteResult = SearchComponents["schemas"]["AutocompleteResult"];

export const SEARCH_PAGE_SIZE = 24;
/** The API refuses page * pageSize over 1200 (F04 section 3). */
export const MAX_SEARCH_PAGE = 1200 / SEARCH_PAGE_SIZE;

export const SEARCH_SORTS = [
  { value: "relevance", label: "Relevance" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "newest", label: "Newest" },
  { value: "top_rated", label: "Top rated" },
] as const;

export type SearchSort = (typeof SEARCH_SORTS)[number]["value"];

/** Everything /search shows is derived from this, and this is derived from the URL. */
export type SearchState = {
  q: string;
  category?: string;
  brands: string[];
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  /** Only products with something available; absent when off. */
  inStock?: true;
  /** `attr.<name>` filters; absent when none is chosen. */
  attributes?: Record<string, string[]>;
  sort: SearchSort;
  page: number;
};

type Query = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function number(value: string | string[] | undefined, max: number): number | undefined {
  const raw = first(value)?.trim();
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= max ? n : undefined;
}

/** Invalid values are dropped, so a hand-edited URL still shows results instead of a 400. */
export function parseSearchState(query: Query): SearchState {
  const state: SearchState = {
    q: (first(query.q) ?? "").trim().slice(0, 100),
    brands: [query.brand ?? []].flat().filter(Boolean).slice(0, 20),
    sort: SEARCH_SORTS.find((s) => s.value === first(query.sort))?.value ?? "relevance",
    page: 1,
  };

  const page = Number(first(query.page));
  if (Number.isInteger(page) && page >= 1 && page <= MAX_SEARCH_PAGE) state.page = page;

  const category = first(query.category);
  if (category && /^[a-zA-Z0-9_-]{1,40}$/.test(category)) state.category = category;

  const min = number(query.minPrice, Number.MAX_SAFE_INTEGER);
  const max = number(query.maxPrice, Number.MAX_SAFE_INTEGER);
  if (min === undefined || max === undefined || min <= max) {
    if (min !== undefined) state.minPrice = min;
    if (max !== undefined) state.maxPrice = max;
  }

  const rating = number(query.rating, 5);
  if (rating) state.rating = rating;

  if (first(query.inStock) === "true") state.inStock = true;

  const attributes = Object.entries(query)
    .filter(([key]) => /^attr\.[a-zA-Z0-9_-]{1,40}$/.test(key))
    .map(
      ([key, value]) => [key.slice(5), [value ?? []].flat().filter(Boolean).slice(0, 20)] as const,
    )
    .filter(([, values]) => values.length > 0)
    .slice(0, 10);
  if (attributes.length > 0) state.attributes = Object.fromEntries(attributes);

  return state;
}

/** Anywhere but /search the category is already part of the path (`/c/<slug>`). */
export function searchHref(state: SearchState, basePath = "/search"): string {
  const qs = new URLSearchParams();
  if (state.q) qs.set("q", state.q);
  if (state.category && basePath === "/search") qs.set("category", state.category);
  for (const brand of state.brands) qs.append("brand", brand);
  if (state.minPrice !== undefined) qs.set("minPrice", String(state.minPrice));
  if (state.maxPrice !== undefined) qs.set("maxPrice", String(state.maxPrice));
  if (state.rating !== undefined) qs.set("rating", String(state.rating));
  if (state.inStock) qs.set("inStock", "true");
  for (const [key, values] of Object.entries(state.attributes ?? {}))
    for (const value of values) qs.append(`attr.${key}`, value);
  if (state.sort !== "relevance") qs.set("sort", state.sort);
  if (state.page > 1) qs.set("page", String(state.page));
  const s = qs.toString();
  return s ? `${basePath}?${s}` : basePath;
}

/** `facets` are the attributes to count (ADR: the web knows the category schema, search does not). */
export function toApiQuery(state: SearchState, facets: string[] = []) {
  const attributes = Object.entries(state.attributes ?? {}).map(([k, v]) => [`attr.${k}`, v]);
  return {
    ...(Object.fromEntries(attributes) as Record<string, string[]>),
    ...(facets.length > 0 && { facet: facets }),
    ...(state.q && { q: state.q }),
    ...(state.category && { category: state.category }),
    ...(state.brands.length > 0 && { brand: state.brands }),
    ...(state.minPrice !== undefined && { minPrice: state.minPrice }),
    ...(state.maxPrice !== undefined && { maxPrice: state.maxPrice }),
    ...(state.rating !== undefined && { rating: state.rating }),
    ...(state.inStock && { inStock: true }),
    sort: state.sort,
    page: state.page,
    pageSize: SEARCH_PAGE_SIZE,
  };
}
