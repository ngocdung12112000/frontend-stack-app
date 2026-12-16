import { createServerApi } from "@/lib/api";

/** BFF for the header search box: the browser never calls the gateway itself. */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) return Response.json({ products: [], categories: [], brands: [] });

  try {
    const { data } = await createServerApi().GET("/api/v1/search/autocomplete", {
      params: { query: { q } },
    });
    if (data) return Response.json(data);
  } catch {
    // fall through
  }
  return Response.json({ code: "SEARCH_UNAVAILABLE" }, { status: 503 });
}
