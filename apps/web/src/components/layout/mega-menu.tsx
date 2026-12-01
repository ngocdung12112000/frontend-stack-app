"use client";

import Link from "next/link";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerClass,
} from "@stackshop/ui";
import type { CategoryNode } from "@/lib/catalog";

/** Category tree as a mega-menu (US-03.1). Roots with children open a panel; leaves are plain links. */
export function MegaMenu({ categories }: { categories: CategoryNode[] }) {
  if (categories.length === 0) return null;
  return (
    <NavigationMenu aria-label="Categories" className="hidden md:flex">
      <NavigationMenuList>
        {categories.map((root) => {
          const children = root.children ?? [];
          if (children.length === 0) {
            return (
              <NavigationMenuItem key={root.id}>
                <NavigationMenuLink asChild className={navigationMenuTriggerClass}>
                  <Link href={`/c/${root.slug}`}>{root.name}</Link>
                </NavigationMenuLink>
              </NavigationMenuItem>
            );
          }
          return (
            <NavigationMenuItem key={root.id}>
              <NavigationMenuTrigger>{root.name}</NavigationMenuTrigger>
              <NavigationMenuContent>
                <div className="grid min-w-64 gap-3 sm:grid-cols-2">
                  <NavigationMenuLink asChild className="font-medium sm:col-span-2">
                    <Link href={`/c/${root.slug}`}>All {root.name}</Link>
                  </NavigationMenuLink>
                  {children.map((child) => (
                    <div key={child.id} className="flex flex-col">
                      <NavigationMenuLink asChild className="font-medium">
                        <Link href={`/c/${child.slug}`}>{child.name}</Link>
                      </NavigationMenuLink>
                      {(child.children ?? []).map((leaf) => (
                        <NavigationMenuLink key={leaf.id} asChild className="text-muted-foreground">
                          <Link href={`/c/${leaf.slug}`}>{leaf.name}</Link>
                        </NavigationMenuLink>
                      ))}
                    </div>
                  ))}
                </div>
              </NavigationMenuContent>
            </NavigationMenuItem>
          );
        })}
      </NavigationMenuList>
    </NavigationMenu>
  );
}
