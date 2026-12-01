import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@stackshop/ui";
import { isOptimizableImage } from "@/lib/image-hosts";

/**
 * Product image through next/image. Allow-listed https hosts are optimized; any other URL an
 * admin pasted (plain URLs until F14) is rendered unoptimized instead of failing.
 */
export function ProductImage({
  src,
  alt,
  sizes,
  priority = false,
  className,
}: {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!src) {
    return (
      <div
        role="img"
        aria-label={alt || "No image available"}
        className={cn(
          "flex size-full items-center justify-center bg-muted text-muted-foreground",
          className,
        )}
      >
        <ImageOff className="size-8" aria-hidden="true" />
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={!isOptimizableImage(src)}
      className={cn("object-cover", className)}
    />
  );
}
