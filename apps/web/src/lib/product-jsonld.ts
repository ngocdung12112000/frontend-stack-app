import type { ProductDetail } from "@/lib/catalog";

/** Canonical site origin for absolute URLs in structured data. Server env, not NEXT_PUBLIC. */
export function siteUrl(): string {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

function stripHtml(html: string | null | undefined): string | undefined {
  if (!html) return undefined;
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text ? text.slice(0, 500) : undefined;
}

/** schema.org Product with an Offer (single price) or AggregateOffer (price range). */
export function buildProductJsonLd(product: ProductDetail, origin = siteUrl()) {
  const variants = (product.variants ?? []).filter((v) => v.isActive !== false);
  const prices = variants.map((v) => v.price ?? 0);
  const currency = product.currency ?? "USD";
  const url = `${origin}/p/${product.slug}`;
  const low = prices.length ? Math.min(...prices) : undefined;
  const high = prices.length ? Math.max(...prices) : undefined;

  const offers =
    low === undefined
      ? undefined
      : low === high
        ? {
            "@type": "Offer",
            url,
            price: low.toFixed(2),
            priceCurrency: currency,
            availability: "https://schema.org/InStock",
          }
        : {
            "@type": "AggregateOffer",
            url,
            lowPrice: low.toFixed(2),
            highPrice: (high ?? low).toFixed(2),
            priceCurrency: currency,
            offerCount: prices.length,
          };

  const rating = product.rating;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.seo?.description || stripHtml(product.description),
    sku: variants.length === 1 ? (variants[0]?.sku ?? undefined) : undefined,
    image: (product.images ?? []).map((i) => i.url).filter(Boolean),
    brand: product.brand?.name ? { "@type": "Brand", name: product.brand.name } : undefined,
    url,
    offers,
    aggregateRating:
      rating && (rating.count ?? 0) > 0
        ? { "@type": "AggregateRating", ratingValue: rating.average, reviewCount: rating.count }
        : undefined,
  };
}

/** JSON for a <script type="application/ld+json">: `<` is escaped so content cannot close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
