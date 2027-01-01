"use client";

import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Button } from "@stackshop/ui";
import { addToCartAction, removeFromCartAction, setQuantityAction } from "@/app/cart-actions";
import type { Cart, CartResult, CartWarning } from "@/lib/cart";

type CartContextValue = {
  /** Null until it was loaded for the first time. */
  cart: Cart | null;
  error: string | null;
  pending: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** acknowledge: the buyer is looking at the lines, so price changes count as seen. */
  refresh: (acknowledge: boolean) => Promise<void>;
  add: (sku: string, quantity: number) => Promise<CartResult>;
  update: (sku: string, quantity: number) => Promise<CartResult>;
  remove: (sku: string) => Promise<CartResult>;
};

const unavailable: Extract<CartResult, { ok: false }> = {
  ok: false,
  code: "CART_UNAVAILABLE",
  message: "The cart is not available. Please try again.",
};

// Without a provider (a component rendered on its own) the cart is simply empty and read-only.
const CartContext = createContext<CartContextValue>({
  cart: null,
  error: null,
  pending: false,
  open: false,
  setOpen: () => {},
  refresh: async () => {},
  add: async () => unavailable,
  update: async () => unavailable,
  remove: async () => unavailable,
});

export const useCart = () => useContext(CartContext);

/**
 * Neither a Server Action nor the cart route can renew a session (the refresh cookie is scoped to
 * /api/auth), so the browser calls the refresh route and then tries again. No page reload, so the
 * action the buyer asked for is not lost. A dead session ends on the login page.
 */
async function renewSession(): Promise<boolean> {
  const response = await fetch("/api/auth/refresh?returnUrl=%2Fapi%2Fcart", { cache: "no-store" });
  if (response.url.includes("/login")) {
    const here = window.location.pathname + window.location.search;
    // The login page is a full navigation here, to drop everything drawn for the old session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/login?returnUrl=${encodeURIComponent(here)}`);
    return false;
  }
  return true;
}

/** Warnings only come with a read; after a change, keep those of the lines that did not change. */
function keepWarnings(previous: Cart | null, next: Cart, sku: string): CartWarning[] {
  const kept = (previous?.warnings ?? []).filter(
    (w) => w.sku !== sku && next.lines.some((l) => l.sku === w.sku),
  );
  return [...kept, ...next.warnings];
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);

  const refresh = useCallback(
    async (acknowledge: boolean) => {
      try {
        const read = () => fetch(`/api/cart?acknowledge=${acknowledge}`, { cache: "no-store" });
        let response = await read();
        if (response.status === 401 && (await renewSession())) {
          response = await read();
          router.refresh();
        }
        if (!response.ok) return;
        const next = (await response.json()) as Cart;
        // A read that does not acknowledge must not hide warnings the buyer is looking at.
        setCart(next);
        setError(null);
      } catch {
        // The badge just stays as it was.
      }
    },
    [router],
  );

  const change = useCallback(
    async (sku: string, action: () => Promise<CartResult>) => {
      setPending(true);
      setError(null);
      try {
        let result = await action();
        if (!result.ok && result.code === "CART_UNAUTHORIZED" && (await renewSession())) {
          result = await action();
          // The header was drawn for an expired session.
          router.refresh();
        }
        if (result.ok) {
          const next = result.cart;
          setCart((previous) => ({ ...next, warnings: keepWarnings(previous, next, sku) }));
        } else {
          setError(result.message);
        }
        return result;
      } catch {
        setError(unavailable.message);
        return unavailable;
      } finally {
        setPending(false);
      }
    },
    [router],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      error,
      pending,
      open,
      setOpen,
      refresh,
      add: (sku, quantity) => change(sku, () => addToCartAction(sku, quantity)),
      update: (sku, quantity) => change(sku, () => setQuantityAction(sku, quantity)),
      remove: (sku) => change(sku, () => removeFromCartAction(sku)),
    }),
    [cart, error, pending, open, refresh, change],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      {/* usePathname is request data on dynamic routes, so it may not block the shell. */}
      <Suspense fallback={null}>
        <CartSync />
      </Suspense>
    </CartContext.Provider>
  );
}

/** Reloads the count after each navigation: signing in or out changes which cart it is. */
function CartSync() {
  const pathname = usePathname();
  const { refresh } = useCart();
  useEffect(() => {
    // The cart page loads (and acknowledges) by itself.
    if (pathname !== "/cart") void refresh(false);
  }, [pathname, refresh]);
  return null;
}

export function CartButton() {
  const { cart, setOpen } = useCart();
  const count = cart?.itemCount ?? 0;
  return (
    <Button variant="ghost" size="icon" asChild className="relative">
      <Link
        href="/cart"
        aria-label={`Cart, ${count} items`}
        onClick={(event) => {
          // A plain click opens the drawer; new-tab clicks still go to the page.
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
          if (window.location.pathname === "/cart") return;
          event.preventDefault();
          setOpen(true);
        }}
      >
        <ShoppingCart className="size-5" aria-hidden="true" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-primary-foreground"
          >
            {count}
          </span>
        )}
      </Link>
    </Button>
  );
}
