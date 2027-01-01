"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Alert, AlertDescription, Button, formatMoney, Skeleton } from "@stackshop/ui";
import { ProductImage } from "@/components/catalog/product-image";
import { MAX_QUANTITY, warningText, type Cart, type CartLine } from "@/lib/cart";
import { useCart } from "./cart-provider";

function Line({ line, cart }: { line: CartLine; cart: Cart }) {
  const { update, remove, pending, setOpen } = useCart();
  const money = (value: number) => formatMoney(value, cart.currency);
  const warnings = cart.warnings.filter((w) => w.sku === line.sku);
  const gone = line.status !== "Ok";

  return (
    <li className="flex gap-3 py-4">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-md border">
        <ProductImage src={line.imageUrl} alt="" sizes="80px" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/p/${line.slug}`}
              onClick={() => setOpen(false)}
              className="block truncate text-sm font-medium hover:underline"
            >
              {line.name}
            </Link>
            {line.variantLabel && (
              <p className="text-xs text-muted-foreground">{line.variantLabel}</p>
            )}
            <p className="text-xs text-muted-foreground">{money(line.unitPrice)} each</p>
          </div>
          <p
            className={`text-sm font-semibold ${gone ? "text-muted-foreground line-through" : ""}`}
          >
            {money(line.lineTotal)}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={`Decrease quantity of ${line.name}`}
            disabled={pending || line.quantity <= 1}
            onClick={() => void update(line.sku, line.quantity - 1)}
          >
            <Minus aria-hidden="true" />
          </Button>
          <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">
            {line.quantity}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={`Increase quantity of ${line.name}`}
            disabled={pending || gone || line.quantity >= MAX_QUANTITY}
            onClick={() => void update(line.sku, line.quantity + 1)}
          >
            <Plus aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="ml-auto"
            aria-label={`Remove ${line.name}`}
            disabled={pending}
            onClick={() => void remove(line.sku)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>

        {warnings.map((warning) => (
          <Alert key={warning.code} role="status" className="px-3 py-2">
            <AlertDescription>{warningText(warning, money)}</AlertDescription>
          </Alert>
        ))}
      </div>
    </li>
  );
}

/** The lines of the cart, loaded when shown. Used by the drawer and the cart page. */
export function CartLines({ acknowledge = false }: { acknowledge?: boolean }) {
  const { cart, error, refresh } = useCart();

  useEffect(() => {
    void refresh(acknowledge);
  }, [acknowledge, refresh]);

  if (!cart) {
    return (
      <div role="status" aria-label="Loading cart" className="space-y-3 py-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  return (
    <>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {cart.lines.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Your cart is empty.</p>
      ) : (
        <ul className="divide-y">
          {cart.lines.map((line) => (
            <Line key={line.sku} line={line} cart={cart} />
          ))}
        </ul>
      )}
    </>
  );
}

export function CartSummary() {
  const { cart } = useCart();
  if (!cart || cart.lines.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-between text-base font-semibold">
        <span>Subtotal</span>
        <span data-testid="cart-subtotal">{formatMoney(cart.subtotal, cart.currency)}</span>
      </div>
      <p className="text-xs text-muted-foreground">Shipping and tax are calculated at checkout.</p>
      <Button size="lg" disabled>
        Checkout (coming soon)
      </Button>
    </div>
  );
}
