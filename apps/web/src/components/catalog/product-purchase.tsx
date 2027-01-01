"use client";

import { useMemo, useState } from "react";
import { useCart } from "@/components/cart/cart-provider";
import {
  Alert,
  AlertDescription,
  Button,
  PriceTag,
  VariantPicker,
  defaultSelection,
  resolveVariant,
  type OptionLike,
  type VariantLike,
} from "@stackshop/ui";
import { StockBadge, useStock } from "./stock-badge";

export type PurchaseVariant = VariantLike & {
  sku?: string | null;
  price?: number;
  compareAtPrice?: number | null;
};

/**
 * Option -> value selection resolves a SKU, and the price follows it. Only active variants are
 * returned by the API. Stock and prices shown here are display-only: checkout re-validates them.
 */
export function ProductPurchase({
  options,
  variants,
  currency,
}: {
  options: OptionLike[];
  variants: PurchaseVariant[];
  currency: string;
}) {
  const [selection, setSelection] = useState(() => defaultSelection(options, variants));
  const variant = useMemo(
    () => resolveVariant(options, variants, selection) as PurchaseVariant | undefined,
    [options, variants, selection],
  );

  const { add, pending, error, setOpen } = useCart();
  /** The SKU that was last added, to offer "View cart" for it only. */
  const [added, setAdded] = useState<string | null>(null);
  const stock = useStock(variants.flatMap((v) => (v.sku ? [v.sku] : [])));

  const choose = (name: string, value: string) => {
    const next = { ...selection, [name]: value };
    // If the combination does not exist, keep the new value and drop conflicting choices.
    if (!resolveVariant(options, variants, next)) {
      const match = variants.find((v) => v.isActive !== false && v.options?.[name] === value);
      setSelection(match ? { ...defaultSelection(options, [match]) } : next);
      return;
    }
    setSelection(next);
  };

  const availability = variant?.sku ? stock.get(variant.sku.toUpperCase()) : undefined;
  const addSelected = async () => {
    if (!variant?.sku) return;
    setAdded(null);
    if ((await add(variant.sku, 1)).ok) setAdded(variant.sku);
  };

  if (variants.length === 0) {
    return (
      <Alert role="status">
        <AlertDescription>This product is not available right now.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {variant ? (
        <PriceTag
          className="text-2xl"
          price={variant.price ?? 0}
          compareAtPrice={variant.compareAtPrice}
          currency={currency}
        />
      ) : (
        <p className="text-sm text-muted-foreground">Select all options to see the price.</p>
      )}

      <StockBadge availability={availability} />

      {options.length > 0 && (
        <VariantPicker
          options={options}
          variants={variants}
          selection={selection}
          onChange={choose}
        />
      )}

      <div className="flex flex-col gap-2">
        <Button
          size="lg"
          className="w-full sm:w-auto"
          disabled={!variant?.sku || pending || availability?.status === "Out"}
          onClick={() => void addSelected()}
        >
          Add to cart
        </Button>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {added !== null && added === variant?.sku && (
          <p role="status" className="flex items-center gap-2 text-sm">
            Added to your cart.
            <Button variant="link" className="h-auto p-0" onClick={() => setOpen(true)}>
              View cart
            </Button>
          </p>
        )}
        {variant?.sku && (
          <p className="text-xs text-muted-foreground">
            SKU: <span data-testid="selected-sku">{variant.sku}</span>
          </p>
        )}
      </div>
    </div>
  );
}
