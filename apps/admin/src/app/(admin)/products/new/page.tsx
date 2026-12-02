import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@stackshop/ui";
import { adminFetch } from "@/lib/admin-api";
import { ForbiddenPanel, fallbackFor, PageHeader } from "@/components/page-states";
import { getCatalogAccess } from "@/lib/access";
import { ProductEditor } from "@/components/product/product-editor";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader
        title="New product"
        description="Create a draft, then add options, variants and images."
      />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <NewProduct />
      </Suspense>
    </>
  );
}

async function NewProduct() {
  await connection();
  if (!(await getCatalogAccess()).canWrite) return <ForbiddenPanel />;
  const [categories, brands] = await Promise.all([
    adminFetch((api) => api.GET("/api/v1/admin/categories")),
    adminFetch((api) => api.GET("/api/v1/admin/brands")),
  ]);
  if (categories.kind !== "ok") return fallbackFor(categories, "/products/new", "categories");
  if (brands.kind !== "ok") return fallbackFor(brands, "/products/new", "brands");
  return <ProductEditor initial={null} categories={categories.data} brands={brands.data} />;
}
