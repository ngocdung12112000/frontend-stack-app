import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Alert, AlertDescription, Breadcrumbs, Skeleton } from "@stackshop/ui";
import { ProductListSkeleton } from "@/components/catalog/product-list";
import { SearchResults } from "@/components/search/search-results";
import { getCategory, getCategoryTree, type CategoryNode } from "@/lib/catalog";
import { searchProducts } from "@/lib/search";
import { parseSearchState } from "@/lib/search-state";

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
  // The category comes from the path; a text search belongs to /search.
  const state = { ...parseSearchState(await searchParams), category: slug, q: "" };

  const [category, tree] = await Promise.all([getCategory(slug), getCategoryTree()]);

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
  // The attributes to filter by come from the category's own schema (at most 10, the API limit).
  const attributes = (category.data.attributeSchema ?? [])
    .filter((a) => a.filterable)
    .slice(0, 10)
    .map((a) => ({
      key: a.key ?? "",
      label: a.label ?? a.key ?? "",
      type: a.type ?? "",
      unit: a.unit,
    }));
  const result = await searchProducts(
    state,
    attributes.map((a) => a.key),
  );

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

      <div className="mt-6">
        {result ? (
          <SearchResults
            state={state}
            result={result}
            basePath={basePath}
            attributes={attributes}
            emptyMessage="No products in this category yet."
          />
        ) : (
          <LoadError message="We could not load products right now. Please try again in a moment." />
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
