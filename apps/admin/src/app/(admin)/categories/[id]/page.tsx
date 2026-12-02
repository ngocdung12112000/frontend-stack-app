import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@stackshop/ui";
import { adminFetch } from "@/lib/admin-api";
import { fallbackFor, PageHeader } from "@/components/page-states";
import { getCatalogAccess } from "@/lib/access";
import { CategoryForm } from "@/components/entity-forms";

export const metadata: Metadata = { title: "Edit category" };

export default function EditCategoryPage(props: PageProps<"/categories/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <EditCategory params={props.params} />
    </Suspense>
  );
}

async function EditCategory({ params }: { params: PageProps<"/categories/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const { canWrite } = await getCatalogAccess();
  const result = await adminFetch((api) =>
    api.GET("/api/v1/admin/categories/{id}", { params: { path: { id } } }),
  );
  if (result.kind !== "ok") return fallbackFor(result, `/categories/${id}`, "this category");
  return (
    <>
      <PageHeader title={result.data.name ?? "Category"} />
      <CategoryForm
        key={`${id}-${result.data.version}`}
        category={result.data}
        parents={[]}
        readOnly={!canWrite}
      />
    </>
  );
}
