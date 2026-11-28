"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  Button,
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@stackshop/ui";
import type { CategoryNode } from "@/lib/catalog";
import { mainNav, siteConfig } from "@/lib/site";

const itemClass =
  "rounded-md px-3 py-2 text-base font-medium hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none";

export function MobileNav({ categories = [] }: { categories?: CategoryNode[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
          <Menu className="size-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{siteConfig.name}</SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
        </SheetHeader>
        <Separator />
        <nav aria-label="Mobile" className="flex flex-col gap-1 px-4">
          {mainNav.map((item) => (
            <Link key={item.href} href={item.href} onClick={close} className={itemClass}>
              {item.label}
            </Link>
          ))}
        </nav>
        {categories.length > 0 && (
          <>
            <Separator />
            <nav aria-label="Categories" className="flex flex-col gap-1 px-4 pb-6">
              <p className="px-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Categories
              </p>
              {categories.map((root) => (
                <div key={root.id} className="flex flex-col">
                  <Link href={`/c/${root.slug}`} onClick={close} className={itemClass}>
                    {root.name}
                  </Link>
                  {(root.children ?? []).map((child) => (
                    <Link
                      key={child.id}
                      href={`/c/${child.slug}`}
                      onClick={close}
                      className="rounded-md py-1.5 pr-3 pl-7 text-sm text-muted-foreground hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      {child.name}
                    </Link>
                  ))}
                </div>
              ))}
            </nav>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
