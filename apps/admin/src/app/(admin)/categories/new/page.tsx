import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@stackshop/ui";
import { adminFetch } from "@/lib/admin-api";
import { fallbackFor, PageHeader } from "@/components/page-states";
import { CategoryForm } from "@/components/entity-forms";

export const metadata: Metadata = { title: "New category" };

export default function NewCategoryPage() {
  return (
    <>
      <PageHeader title="New category" />
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <NewCategory />
      </Suspense>
    </>
  );
}

async function NewCategory() {
  await connection();
  const parents = await adminFetch((api) => api.GET("/api/v1/admin/categories"));
  if (parents.kind !== "ok") return fallbackFor(parents, "/categories/new", "categories");
  return <CategoryForm parents={parents.data} />;
}
