import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@stackshop/ui";
import { adminFetch } from "@/lib/admin-api";
import { fallbackFor, PageHeader } from "@/components/page-states";
import { getCatalogAccess } from "@/lib/access";
import { ProductEditor } from "@/components/product/product-editor";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage(props: PageProps<"/products/[id]">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <EditProduct params={props.params} />
    </Suspense>
  );
}

async function EditProduct({ params }: { params: PageProps<"/products/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const path = `/products/${id}`;
  const { canWrite } = await getCatalogAccess();
  const [product, categories, brands] = await Promise.all([
    adminFetch((api) => api.GET("/api/v1/admin/products/{id}", { params: { path: { id } } })),
    adminFetch((api) => api.GET("/api/v1/admin/categories")),
    adminFetch((api) => api.GET("/api/v1/admin/brands")),
  ]);
  if (product.kind !== "ok") return fallbackFor(product, path, "this product");
  if (categories.kind !== "ok") return fallbackFor(categories, path, "categories");
  if (brands.kind !== "ok") return fallbackFor(brands, path, "brands");

  return (
    <>
      <PageHeader title={product.data.name ?? "Product"} description={`/p/${product.data.slug}`} />
      {/* Re-key on version-less identity: the editor owns the version from here on. */}
      <ProductEditor
        initial={product.data}
        categories={categories.data}
        brands={brands.data}
        readOnly={!canWrite}
      />
    </>
  );
}

function EditorSkeleton() {
  return (
    <div className="grid gap-4" role="status" aria-label="Loading product">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
