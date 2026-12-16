import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { Button } from "@stackshop/ui";
import { mainNav, siteConfig } from "@/lib/site";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Suspense } from "react";
import { CategoryMenu, MobileNavWithCategories } from "./category-menu";
import { MobileNav } from "./mobile-nav";
import { UserMenu } from "./user-menu";
import { SearchCommand } from "@/components/search/search-command";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <Suspense fallback={<MobileNav />}>
          <MobileNavWithCategories />
        </Suspense>
        <Link
          href="/"
          className="rounded-md text-lg font-bold tracking-tight focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {siteConfig.name}
        </Link>

        <nav aria-label="Main" className="ml-4 hidden items-center gap-1 md:flex">
          {mainNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Suspense fallback={null}>
          <CategoryMenu />
        </Suspense>

        <SearchCommand />

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/cart" aria-label="Cart, 0 items">
              <ShoppingCart className="size-5" aria-hidden="true" />
            </Link>
          </Button>
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
