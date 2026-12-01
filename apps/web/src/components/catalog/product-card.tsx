import Link from "next/link";
import { PriceTag, RatingStars } from "@stackshop/ui";
import type { ProductCardData } from "@/lib/catalog";
import { ProductImage } from "./product-image";

export function ProductCard({ product }: { product: ProductCardData }) {
  const href = `/p/${product.slug}`;
  return (
    <article className="group relative flex flex-col gap-3 rounded-lg border bg-card p-3 transition-shadow focus-within:ring-[3px] focus-within:ring-ring/50 hover:shadow-md">
      <div className="relative aspect-square overflow-hidden rounded-md bg-muted">
        <ProductImage
          src={product.imageUrl}
          alt=""
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1">
        {product.brandName && (
          <p className="text-xs tracking-wide text-muted-foreground uppercase">
            {product.brandName}
          </p>
        )}
        <h3 className="line-clamp-2 text-sm font-medium">
          {/* The stretched link makes the whole card clickable with a single tab stop. */}
          <Link
            href={href}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {product.name}
          </Link>
        </h3>
        {(product.ratingCount ?? 0) > 0 && (
          <RatingStars average={product.ratingAverage ?? 0} count={product.ratingCount} />
        )}
        <PriceTag
          className="mt-auto pt-1"
          price={product.price ?? 0}
          compareAtPrice={product.compareAtPrice}
          currency={product.currency ?? "USD"}
        />
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col gap-3 rounded-lg border p-3">
      <div className="aspect-square rounded-md bg-muted" />
      <div className="h-4 w-3/4 rounded bg-muted" />
      <div className="h-4 w-1/3 rounded bg-muted" />
    </div>
  );
}
