import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Alert, AlertDescription, Breadcrumbs, RatingStars, Skeleton } from "@stackshop/ui";
import { ProductGallery } from "@/components/catalog/product-gallery";
import { ProductPurchase } from "@/components/catalog/product-purchase";
import { ProductTabs, buildSpecRows } from "@/components/catalog/product-tabs";
import { getCategory, getCategoryTree, getProduct, type CategoryNode } from "@/lib/catalog";
import { buildProductJsonLd, serializeJsonLd, siteUrl } from "@/lib/product-jsonld";

export async function generateMetadata(props: PageProps<"/p/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const result = await getProduct(slug);
  if (!result.ok) return { title: "Product", robots: { index: false } };
  const p = result.data;
  const title = p.seo?.title || p.name || "Product";
  const description =
    p.seo?.description ||
    (p.description ?? "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160);
  const image = p.images?.[0]?.url;
  return {
    title,
    description: description || undefined,
    alternates: { canonical: `${siteUrl()}/p/${slug}` },
    openGraph: {
      title,
      description: description || undefined,
      images: image ? [image] : undefined,
    },
  };
}

export default function ProductPage(props: PageProps<"/p/[slug]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Suspense fallback={<ProductPageSkeleton />}>
        <ProductContent params={props.params} />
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

async function ProductContent({ params }: { params: PageProps<"/p/[slug]">["params"] }) {
  const { slug } = await params;
  const result = await getProduct(slug);

  if (!result.ok) {
    if (result.notFound) notFound(); // CATALOG_PRODUCT_NOT_FOUND (also archived, AC-6)
    return (
      <Alert variant="destructive" role="alert">
        <AlertDescription>
          We could not load this product right now. Please try again in a moment.
        </AlertDescription>
      </Alert>
    );
  }

  const product = result.data;
  const path = product.categoryPath ?? [];
  const leaf = path[path.length - 1];
  const [tree, category] = await Promise.all([
    getCategoryTree(),
    leaf ? getCategory(leaf) : Promise.resolve(null),
  ]);
  const nodes = tree.ok ? tree.data : [];
  const crumbs = path.map((s) => ({ label: findNode(nodes, s)?.name ?? s, href: `/c/${s}` }));
  const specs = buildSpecRows(
    product.attributes,
    category && category.ok ? category.data.attributeSchema : null,
  );

  const images = (product.images ?? [])
    .filter((i) => !!i.url)
    .map((i) => ({ url: i.url as string, thumbUrl: i.thumbUrl, alt: i.alt }));
  const jsonLd = buildProductJsonLd(product);

  return (
    <>
      <script
        type="application/ld+json"
        // Own, serialised data with "<" escaped; never user HTML.
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Breadcrumbs
        className="mb-6"
        items={[{ label: "Home", href: "/" }, ...crumbs, { label: product.name ?? slug }]}
        renderLink={({ href, children, className }) => (
          <Link href={href} className={className}>
            {children}
          </Link>
        )}
      />
      <div className="grid gap-8 lg:grid-cols-2">
        <ProductGallery images={images} name={product.name ?? ""} />
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            {product.brand?.name && (
              <p className="text-sm tracking-wide text-muted-foreground uppercase">
                {product.brand.name}
              </p>
            )}
            <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
            {(product.rating?.count ?? 0) > 0 && (
              <RatingStars average={product.rating?.average ?? 0} count={product.rating?.count} />
            )}
          </div>
          <ProductPurchase
            options={(product.options ?? []).map((o) => ({ name: o.name, values: o.values }))}
            variants={(product.variants ?? []).map((v) => ({
              sku: v.sku,
              options: v.options,
              price: v.price,
              compareAtPrice: v.compareAtPrice,
              isActive: v.isActive,
            }))}
            currency={product.currency ?? "USD"}
          />
        </div>
      </div>
      <div className="mt-10 max-w-3xl">
        <ProductTabs description={product.description} specs={specs} />
      </div>
    </>
  );
}

function ProductPageSkeleton() {
  return (
    <div role="status" aria-label="Loading product" className="grid gap-8 lg:grid-cols-2">
      <Skeleton className="aspect-square w-full" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  );
}
