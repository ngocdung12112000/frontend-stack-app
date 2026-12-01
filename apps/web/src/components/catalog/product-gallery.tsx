"use client";

import { useState } from "react";
import { cn } from "@stackshop/ui";
import { ProductImage } from "./product-image";

export type GalleryImage = { url: string; thumbUrl?: string | null; alt?: string | null };

/** Main image with a thumbnail strip. Thumbnails are real buttons (keyboard accessible). */
export function ProductGallery({ images, name }: { images: GalleryImage[]; name: string }) {
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <div className="flex flex-col gap-3" data-testid="product-gallery">
      <div className="relative aspect-square overflow-hidden rounded-lg border bg-muted">
        <ProductImage
          src={current?.url}
          alt={current?.alt || name}
          sizes="(min-width: 1024px) 50vw, 100vw"
          priority
        />
      </div>
      {images.length > 1 && (
        <ul className="flex flex-wrap gap-2" aria-label="Product images">
          {images.map((img, i) => (
            <li key={`${img.url}-${i}`}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show image ${i + 1} of ${images.length}`}
                aria-current={i === active ? "true" : undefined}
                className={cn(
                  "relative block size-16 overflow-hidden rounded-md border-2 bg-muted outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  i === active ? "border-primary" : "border-transparent hover:border-border",
                )}
              >
                <ProductImage src={img.thumbUrl || img.url} alt="" sizes="64px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
