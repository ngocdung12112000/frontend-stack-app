import Link from "next/link";
import { Suspense } from "react";
import { Button, Skeleton } from "@stackshop/ui";
import { AccountDeletedNotice } from "@/components/account/account-deleted-notice";
import { ProductList, ProductListSkeleton } from "@/components/catalog/product-list";
import { getCategoryTree } from "@/lib/catalog";

export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <AccountDeletedNotice />
      </Suspense>
      <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-16 text-center sm:px-6 sm:py-24">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Welcome to StackShop</h1>
        <p className="text-lg text-muted-foreground">
          Browse the catalog by category, pick your options and find what you need.
        </p>
        <Suspense fallback={<Skeleton className="h-10 w-40" />}>
          <BrowseButton />
        </Suspense>
      </section>
      <section aria-labelledby="products-heading" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <h2 id="products-heading" className="mb-4 text-2xl font-semibold">
          New arrivals
        </h2>
        {/* Cached (use cache, ~60s, tag "products"): see lib/catalog.ts. */}
        <Suspense fallback={<ProductListSkeleton />}>
          <ProductList />
        </Suspense>
      </section>
    </>
  );
}

/** Links to the first category (or the whole catalogue is not browsable yet: search is F05). */
async function BrowseButton() {
  const tree = await getCategoryTree();
  const first = tree.ok ? tree.data[0] : undefined;
  if (!first) return null;
  return (
    <Button asChild size="lg">
      <Link href={`/c/${first.slug}`}>Browse {first.name}</Link>
    </Button>
  );
}
