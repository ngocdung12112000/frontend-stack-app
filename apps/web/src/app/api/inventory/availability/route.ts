import { createServerApi } from "@/lib/api";
import { MAX_AVAILABILITY_SKUS } from "@/lib/stock";

/** BFF for the stock badge: the browser never calls the gateway itself. */
export async function GET(request: Request) {
  const skus = (new URL(request.url).searchParams.get("skus") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 64)
    .slice(0, MAX_AVAILABILITY_SKUS);
  if (skus.length === 0) return Response.json([]);

  try {
    const { data } = await createServerApi().GET("/api/v1/inventory/availability", {
      params: { query: { skus: skus.join(",") } },
    });
    if (data) return Response.json(data);
  } catch {
    // fall through
  }
  return Response.json({ code: "INVENTORY_UNAVAILABLE" }, { status: 503 });
}
