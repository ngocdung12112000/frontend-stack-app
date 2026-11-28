import * as React from "react";
import { StarIcon } from "lucide-react";

import { cn } from "../lib/utils";

function RatingStars({
  average,
  count,
  className,
}: {
  average: number;
  count?: number;
  className?: string;
}) {
  const rounded = Math.round(Math.min(5, Math.max(0, average)) * 2) / 2;
  return (
    <div
      className={cn("flex items-center gap-1 text-sm", className)}
      role="img"
      aria-label={`Rated ${average.toFixed(1)} out of 5${count !== undefined ? ` from ${count} reviews` : ""}`}
    >
      <span className="flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <StarIcon
            key={i}
            className={cn(
              "size-4",
              rounded >= i ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40",
            )}
          />
        ))}
      </span>
      {count !== undefined && <span className="text-muted-foreground">({count})</span>}
    </div>
  );
}

export { RatingStars };
