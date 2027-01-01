// @vitest-environment node
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "@/mocks/server";
import { addToCartAction, setQuantityAction } from "./cart-actions";
import { mergeGuestCart } from "@/lib/cart-server";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
  headers: async () => new Headers({ host: "localhost:3000" }),
}));

const base = "http://localhost:5000/api/v1/carts";
const cart = { lines: [], subtotal: 0, currency: "USD", itemCount: 1, warnings: [] };
const ULID = /^[0-9A-HJKMNP-TV-Z]{26}$/;

describe("cart actions", () => {
  beforeEach(() => jar.clear());

  it("gives a first-time visitor a cart id and sends it", async () => {
    let sent: string | null = null;
    server.use(
      http.post(`${base}/current/items`, ({ request }) => {
        sent = request.headers.get("x-cart-id");
        return HttpResponse.json(cart);
      }),
    );

    const result = await addToCartAction("SKU-1", 1);

    expect(result).toMatchObject({ ok: true, cart: { itemCount: 1 } });
    expect(sent).toMatch(ULID);
    expect(jar.get("cid")).toBe(sent);
  });

  it("sends the access token of a signed-in user and no cart id", async () => {
    jar.set("at", "token-1");
    let headers = new Headers();
    server.use(
      http.post(`${base}/current/items`, ({ request }) => {
        headers = request.headers;
        return HttpResponse.json(cart);
      }),
    );

    await addToCartAction("SKU-1", 1);

    expect(headers.get("authorization")).toBe("Bearer token-1");
    expect(headers.get("x-cart-id")).toBeNull();
  });

  it("passes on how many are left when stock is short", async () => {
    server.use(
      http.post(`${base}/current/items`, () =>
        HttpResponse.json({ code: "CART_INSUFFICIENT_STOCK", available: 3 }, { status: 409 }),
      ),
    );

    const result = await addToCartAction("SKU-1", 5);

    expect(result).toEqual({
      ok: false,
      code: "CART_INSUFFICIENT_STOCK",
      message: "Only 3 left in stock.",
    });
  });

  it("asks to sign in again when the token is no longer accepted", async () => {
    jar.set("at", "expired");
    server.use(
      http.patch(`${base}/current/items/SKU-1`, () =>
        HttpResponse.json({ code: "CART_UNAUTHORIZED" }, { status: 401 }),
      ),
    );

    expect(await setQuantityAction("SKU-1", 2)).toMatchObject({
      ok: false,
      code: "CART_UNAUTHORIZED",
    });
  });
});

describe("mergeGuestCart", () => {
  beforeEach(() => jar.clear());

  it("merges the guest cart and forgets its id", async () => {
    jar.set("cid", "01ARZ3NDEKTSV4RRFFQ69G5FAV");
    let body: unknown;
    server.use(
      http.post(`${base}/merge`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(cart);
      }),
    );

    await mergeGuestCart("token-1");

    expect(body).toEqual({ guestCartId: "01ARZ3NDEKTSV4RRFFQ69G5FAV" });
    expect(jar.has("cid")).toBe(false);
  });

  it("keeps the id and does not throw when merging fails, so login still works", async () => {
    jar.set("cid", "01ARZ3NDEKTSV4RRFFQ69G5FAV");
    server.use(http.post(`${base}/merge`, () => HttpResponse.error()));

    await expect(mergeGuestCart("token-1")).resolves.toBeUndefined();

    expect(jar.has("cid")).toBe(true);
  });
});
