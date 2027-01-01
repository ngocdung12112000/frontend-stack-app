import { readCart } from "@/lib/cart-server";

/** BFF for the cart badge, drawer and page: the browser never calls the gateway itself. */
export async function GET(request: Request) {
  const result = await readCart(new URL(request.url).searchParams.get("acknowledge") === "true");
  if (result.ok) {
    return Response.json(result.cart, { headers: { "Cache-Control": "no-store" } });
  }
  return Response.json(
    { code: result.code },
    { status: result.code === "CART_UNAUTHORIZED" ? 401 : 503 },
  );
}
