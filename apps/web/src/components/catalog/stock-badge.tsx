"use client";

import { useEffect, useState } from "react";
import { Badge } from "@stackshop/ui";
import { MAX_AVAILABILITY_SKUS, stockLabel, type Availability } from "@/lib/stock";

/**
 * Stock of all the product's SKUs, asked once per page view. Stays empty when it cannot be read:
 * the badge is a hint, and checkout is what re-validates stock.
 */
export function useStock(skus: string[]): Map<string, Availability> {
  const [stock, setStock] = useState(() => new Map<string, Availability>());
  const query = skus.slice(0, MAX_AVAILABILITY_SKUS).join(",");

  useEffect(() => {
    if (!query) return;
    const abort = new AbortController();
    fetch(`/api/inventory/availability?skus=${encodeURIComponent(query)}`, {
      signal: abort.signal,
    })
      .then((r) => (r.ok ? (r.json() as Promise<Availability[]>) : []))
      .then((lines) => setStock(new Map(lines.map((l) => [(l.sku ?? "").toUpperCase(), l]))))
      .catch(() => {});
    return () => abort.abort();
  }, [query]);

  return stock;
}

export function StockBadge({ availability }: { availability: Availability | undefined }) {
  if (!availability) return null;
  const { text, tone } = stockLabel(availability);
  return (
    <Badge variant={tone} className="self-start" data-testid="stock-status">
      {text}
    </Badge>
  );
}
