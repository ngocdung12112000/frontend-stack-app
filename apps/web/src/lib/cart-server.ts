import "server-only";

import type { CartComponents } from "@ngocdung12112000/api-client";
import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { AT_COOKIE, isSecureRequest } from "@stackshop/auth";
import { createServerApi } from "@/lib/api";
import { cartMessage, EMPTY_CART, type Cart, type CartResult } from "@/lib/cart";

/** Holds the id of a guest cart. httpOnly: only the server sends it to the gateway. */
export const CART_COOKIE = "cid";
const GUEST_TTL_SECONDS = 7 * 24 * 60 * 60;
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** A random ULID-shaped id: it is the only thing that protects a guest cart, so no timestamp. */
export function newCartId(): string {
  return Array.from(randomBytes(26), (byte) => CROCKFORD[byte % 32]).join("");
}

/**
 * The token of a signed-in user, otherwise the guest id. A token that expired is still sent:
 * the gateway answers 401 and the session is refreshed, instead of silently showing a guest cart.
 * Returns null for a visitor who has no cart yet (only a write may create one).
 */
async function identify(create: boolean): Promise<Record<string, string> | null> {
  const jar = await cookies();
  const token = jar.get(AT_COOKIE)?.value;
  if (token) return { Authorization: `Bearer ${token}` };

  let id = jar.get(CART_COOKIE)?.value;
  if (create) {
    id ??= newCartId();
    // Written on every change, so the cookie lives as long as the cart does (sliding 7 days).
    jar.set(CART_COOKIE, id, {
      httpOnly: true,
      secure: isSecureRequest(await headers()),
      sameSite: "lax",
      path: "/",
      maxAge: GUEST_TTL_SECONDS,
    });
  }
  return id ? { "X-Cart-Id": id } : null;
}

type CartView = CartComponents["schemas"]["CartView"];

function toCart(view: CartView): Cart {
  return {
    subtotal: view.subtotal ?? 0,
    currency: view.currency ?? "USD",
    itemCount: view.itemCount ?? 0,
    lines: (view.lines ?? []).map((l) => ({
      sku: l.sku ?? "",
      slug: l.slug ?? "",
      name: l.name ?? "",
      variantLabel: l.variantLabel ?? "",
      imageUrl: l.imageUrl ?? null,
      unitPrice: l.unitPrice ?? 0,
      quantity: l.quantity ?? 0,
      lineTotal: l.lineTotal ?? 0,
      status: l.status ?? "Ok",
    })),
    warnings: (view.warnings ?? []).map((w) => ({
      code: w.code ?? "",
      sku: w.sku ?? "",
      oldPrice: w.oldPrice,
      newPrice: w.newPrice,
      quantity: w.quantity,
    })),
  };
}

type Call = (
  headers: Record<string, string>,
) => Promise<{ data?: CartView; error?: unknown; response: Response }>;

async function run(create: boolean, call: Call): Promise<CartResult> {
  const identity = await identify(create);
  if (!identity) return { ok: true, cart: EMPTY_CART };

  try {
    const { data, error, response } = await call(identity);
    if (data) return { ok: true, cart: toCart(data) };

    const problem = (error ?? {}) as { code?: string; available?: number };
    const code =
      response.status === 401 ? "CART_UNAUTHORIZED" : (problem.code ?? "CART_UNAVAILABLE");
    return { ok: false, code, message: cartMessage(code, problem.available) };
  } catch {
    return { ok: false, code: "CART_UNAVAILABLE", message: cartMessage("CART_UNAVAILABLE") };
  }
}

export const readCart = (acknowledge: boolean) =>
  run(false, (headers) =>
    createServerApi().GET("/api/v1/carts/current", {
      params: { query: { acknowledge } },
      headers,
    }),
  );

export const addItem = (sku: string, quantity: number) =>
  run(true, (headers) =>
    createServerApi().POST("/api/v1/carts/current/items", { body: { sku, quantity }, headers }),
  );

export const setQuantity = (sku: string, quantity: number) =>
  run(true, (headers) =>
    createServerApi().PATCH("/api/v1/carts/current/items/{sku}", {
      params: { path: { sku } },
      body: { quantity },
      headers,
    }),
  );

export const removeItem = (sku: string) =>
  run(true, (headers) =>
    createServerApi().DELETE("/api/v1/carts/current/items/{sku}", {
      params: { path: { sku } },
      headers,
    }),
  );

/**
 * F06 US-06.3: called right after sign-in. A failure never blocks the login; the guest id is
 * kept, so the next login tries again.
 */
export async function mergeGuestCart(accessToken: string): Promise<void> {
  const jar = await cookies();
  const guestCartId = jar.get(CART_COOKIE)?.value;
  if (!guestCartId) return;

  try {
    const { response } = await createServerApi().POST("/api/v1/carts/merge", {
      body: { guestCartId },
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (response.ok) jar.delete(CART_COOKIE);
  } catch {
    // Best effort.
  }
}
