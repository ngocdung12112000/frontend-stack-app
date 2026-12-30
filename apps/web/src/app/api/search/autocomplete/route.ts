import { createServerApi } from "@/lib/api";
import { getCategoryTree, type CategoryNode } from "@/lib/catalog";

/** The search index only holds category slugs. An unreadable tree leaves the slugs as labels. */
async function categoryNames() {
  const names = new Map<string, string>();
  const tree = await getCategoryTree();
  const walk = (nodes: CategoryNode[]) => {
    for (const n of nodes) {
      if (n.slug && n.name) names.set(n.slug, n.name);
      walk(n.children ?? []);
    }
  };
  if (tree.ok) walk(tree.data);
  return names;
}

/** BFF for the header search box: the browser never calls the gateway itself. */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) return Response.json({ products: [], categories: [], brands: [] });

  try {
    const { data } = await createServerApi().GET("/api/v1/search/autocomplete", {
      params: { query: { q } },
    });
    if (data) {
      const names = await categoryNames();
      const categories = (data.categories ?? []).map((c) => ({
        ...c,
        name: names.get(c.slug ?? "") ?? c.slug,
      }));
      return Response.json({ ...data, categories });
    }
  } catch {
    // fall through
  }
  return Response.json({ code: "SEARCH_UNAVAILABLE" }, { status: 503 });
}
