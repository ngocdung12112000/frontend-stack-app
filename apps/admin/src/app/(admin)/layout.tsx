import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Button, Skeleton } from "@stackshop/ui";
import { isStaff, refreshUrl } from "@stackshop/auth";
import { getCurrentUser } from "@stackshop/auth/server";
import { AdminNav, type NavItem } from "@/components/admin-nav";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { canReadCatalog, canReadInventory } from "@/lib/permissions";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  // No valid access token: let the refresh handler decide (it sends dead sessions to /login).
  if (!user) redirect(refreshUrl("/products"));
  // F01 AC-8: a signed-in non-staff user (e.g. a storefront customer session on the same
  // host) is signed out and told they are not authorised.
  if (!isStaff(user)) redirect("/api/auth/denied");

  const items: NavItem[] = [];
  if (canReadCatalog(user))
    items.push(
      { href: "/products", label: "Products", icon: "products" },
      { href: "/categories", label: "Categories", icon: "categories" },
      { href: "/brands", label: "Brands", icon: "brands" },
    );
  if (canReadInventory(user))
    items.push({ href: "/inventory", label: "Inventory", icon: "inventory" });

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
        <span className="text-lg font-bold tracking-tight">StackShop admin</span>
        <div className="ml-auto flex items-center gap-2">
          <span
            className="hidden text-sm text-muted-foreground sm:inline"
            data-testid="signed-in-as"
          >
            {user.fullName || user.email} ({user.roles.join(", ")})
          </span>
          <ThemeToggle />
          <form action="/api/auth/logout" method="post">
            <Button type="submit" variant="outline" size="sm">
              Log out
            </Button>
          </form>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 md:flex-row">
        <aside className="md:w-52 md:shrink-0">
          <AdminNav items={items} />
        </aside>
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-screen flex-col" role="status" aria-label="Loading admin">
      <div className="h-14 border-b" />
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-6 py-6">
        <Skeleton className="hidden h-40 w-52 md:block" />
        <Skeleton className="h-96 flex-1" />
      </div>
    </div>
  );
}
