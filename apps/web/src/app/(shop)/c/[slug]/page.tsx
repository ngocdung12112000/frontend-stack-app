import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Alert, AlertDescription, Breadcrumbs, Skeleton } from "@stackshop/ui";
import { Pagination, SortLinks } from "@/components/catalog/listing-controls";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductListSkeleton } from "@/components/catalog/product-list";
import {
  getCategory,
  getCategoryTree,
  getProducts,
  parsePage,
  parseSort,
  type CategoryNode,
} from "@/lib/catalog";
import { firstParam } from "@/lib/search-params";

const PAGE_SIZE = 12;

export async function generateMetadata(props: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const category = await getCategory(slug);
  return category.ok
    ? {
        title: category.data.name ?? "Category",
        description: `Shop ${category.data.name} at StackShop.`,
        alternates: { canonical: `/c/${slug}` },
      }
    : { title: "Category", robots: { index: false } };
}

export default function CategoryPage(props: PageProps<"/c/[slug]">) {
  // Params and search params are awaited inside <Suspense>: the shell streams immediately.
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Suspense fallback={<CategoryPageSkeleton />}>
        <CategoryContent params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

function findNode(nodes: CategoryNode[], slug: string): CategoryNode | undefined {
  for (const n of nodes) {
    if (n.slug === slug) return n;
    const hit = findNode(n.children ?? [], slug);
    if (hit) return hit;
  }
  return undefined;
}

async function CategoryContent({
  params,
  searchParams,
}: {
  params: PageProps<"/c/[slug]">["params"];
  searchParams: PageProps<"/c/[slug]">["searchParams"];
}) {
  const { slug } = await params;
  const query = await searchParams;
  const sort = parseSort(firstParam(query.sort));
  const page = parsePage(firstParam(query.page));

  const [category, tree, products] = await Promise.all([
    getCategory(slug),
    getCategoryTree(),
    getProducts({ category: slug, sort, page, pageSize: PAGE_SIZE }),
  ]);

  if (!category.ok) {
    if (category.notFound) notFound(); // CATALOG_CATEGORY_NOT_FOUND
    return <LoadError message="We could not load this category right now." />;
  }

  const nodes = tree.ok ? tree.data : [];
  // category.path holds ancestor slugs ending with the category's own slug.
  const trail = (category.data.path?.length ? category.data.path : [slug]).map((s) => ({
    label: findNode(nodes, s)?.name ?? (s === slug ? (category.data.name ?? s) : s),
    href: `/c/${s}`,
  }));
  const children = findNode(nodes, slug)?.children ?? [];
  const basePath = `/c/${slug}`;

  return (
    <>
      <Breadcrumbs
        className="mb-4"
        items={[{ label: "Home", href: "/" }, ...trail]}
        renderLink={({ href, children: label, className }) => (
          <Link href={href} className={className}>
            {label}
          </Link>
        )}
      />
      <h1 className="text-3xl font-bold tracking-tight">{category.data.name}</h1>

      {children.length > 0 && (
        <nav aria-label="Subcategories" className="mt-4 flex flex-wrap gap-2">
          {children.map((c) => (
            <Link
              key={c.id}
              href={`/c/${c.slug}`}
              className="rounded-full border px-3 py-1 text-sm hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {products.ok
            ? `${products.data.totalCount ?? 0} product${products.data.totalCount === 1 ? "" : "s"}`
            : ""}
        </p>
        <SortLinks basePath={basePath} sort={sort} />
      </div>

      <div className="mt-6">
        {!products.ok ? (
          <LoadError message="We could not load products right now. Please try again in a moment." />
        ) : (products.data.items ?? []).length === 0 ? (
          <div className="rounded-lg border border-dashed p-10 text-center">
            <p className="font-medium">No products in this category yet.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {page > 1 ? (
                <Link href={basePath} className="underline">
                  Back to the first page
                </Link>
              ) : (
                "Check back soon."
              )}
            </p>
          </div>
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {(products.data.items ?? []).map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
            <Pagination
              basePath={basePath}
              sort={sort}
              page={products.data.page ?? page}
              pageSize={products.data.pageSize ?? PAGE_SIZE}
              totalCount={products.data.totalCount ?? 0}
            />
          </>
        )}
      </div>
    </>
  );
}

function LoadError({ message }: { message: string }) {
  return (
    <Alert variant="destructive" role="alert">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

function CategoryPageSkeleton() {
  return (
    <div role="status" aria-label="Loading category" className="flex flex-col gap-4">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-9 w-72" />
      <ProductListSkeleton count={8} />
    </div>
  );
}
