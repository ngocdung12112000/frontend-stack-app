"use client";

import Link from "next/link";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@stackshop/ui";
import type { CategoryNode } from "@/lib/catalog";

/**
 * Category tree as ONE "Categories" nav item (US-03.1). Its panel lists every root category as a
 * column (root link, then its subcategories), so the header stays short however many roots exist.
 */
export function MegaMenu({ categories }: { categories: CategoryNode[] }) {
  if (categories.length === 0) return null;
  return (
    <NavigationMenu aria-label="Categories" className="hidden md:flex">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Categories</NavigationMenuTrigger>
          <NavigationMenuContent>
            <div className="grid min-w-64 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((root) => (
                <div key={root.id} className="flex flex-col">
                  <NavigationMenuLink asChild className="font-medium">
                    <Link href={`/c/${root.slug}`}>{root.name}</Link>
                  </NavigationMenuLink>
                  {(root.children ?? []).map((child) => (
                    <div key={child.id} className="flex flex-col">
                      <NavigationMenuLink asChild className="text-muted-foreground">
                        <Link href={`/c/${child.slug}`}>{child.name}</Link>
                      </NavigationMenuLink>
                      {(child.children ?? []).map((leaf) => (
                        <NavigationMenuLink
                          key={leaf.id}
                          asChild
                          className="pl-6 text-muted-foreground"
                        >
                          <Link href={`/c/${leaf.slug}`}>{leaf.name}</Link>
                        </NavigationMenuLink>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
