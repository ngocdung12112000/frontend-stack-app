import "server-only";
import { createServerApi } from "@/lib/api";
import { toApiQuery, type SearchResult, type SearchState } from "@/lib/search-state";

/** Not cached: the combinations of text and filters are unbounded, and results should be fresh. Null means search is unavailable. */
export async function searchProducts(state: SearchState): Promise<SearchResult | null> {
  try {
    const { data } = await createServerApi().GET("/api/v1/search/products", {
      params: { query: toApiQuery(state) },
    });
    return data ?? null;
  } catch {
    return null;
  }
}
