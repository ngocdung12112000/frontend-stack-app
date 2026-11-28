import * as React from "react";
import { ChevronRightIcon } from "lucide-react";

import { cn } from "../lib/utils";

export type BreadcrumbEntry = { label: string; href?: string };

/** `renderLink` lets apps inject next/link; defaults to a plain anchor. */
function Breadcrumbs({
  items,
  renderLink,
  className,
}: {
  items: BreadcrumbEntry[];
  renderLink?: (props: {
    href: string;
    children: React.ReactNode;
    className: string;
  }) => React.ReactNode;
  className?: string;
}) {
  const linkClass =
    "rounded-sm hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none";
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="inline-flex items-center gap-1.5">
              {item.href && !last ? (
                renderLink ? (
                  renderLink({ href: item.href, children: item.label, className: linkClass })
                ) : (
                  <a href={item.href} className={linkClass}>
                    {item.label}
                  </a>
                )
              ) : (
                <span
                  className={cn(last && "font-medium text-foreground")}
                  aria-current={last ? "page" : undefined}
                >
                  {item.label}
                </span>
              )}
              {!last && <ChevronRightIcon className="size-3.5" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export { Breadcrumbs };
