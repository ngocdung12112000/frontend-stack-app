import * as React from "react";

import { cn } from "../lib/utils";

export function formatMoney(amount: number, currency: string, locale = "en-US"): string {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** Price with an optional strikethrough compare-at (sale) price. Display only: checkout revalidates. */
function PriceTag({
  price,
  compareAtPrice,
  currency,
  locale,
  prefix,
  className,
}: {
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  locale?: string;
  /** e.g. "From" for a lowest-variant price. */
  prefix?: string;
  className?: string;
}) {
  const onSale = typeof compareAtPrice === "number" && compareAtPrice > price;
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2", className)} data-slot="price-tag">
      {prefix && <span className="text-xs text-muted-foreground">{prefix}</span>}
      <span className={cn("font-semibold", onSale && "text-destructive")}>
        {formatMoney(price, currency, locale)}
      </span>
      {onSale && (
        <>
          <span className="sr-only">, was </span>
          <s className="text-sm text-muted-foreground">
            {formatMoney(compareAtPrice, currency, locale)}
          </s>
        </>
      )}
    </p>
  );
}

export { PriceTag };
