import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@stackshop/ui";
import { adminFetch } from "@/lib/admin-api";
import { fallbackFor, PageHeader } from "@/components/page-states";
import { getCatalogAccess } from "@/lib/access";
import { BrandForm } from "@/components/entity-forms";

export const metadata: Metadata = { title: "Edit brand" };

export default function EditBrandPage(props: PageProps<"/brands/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-80 w-full" />}>
      <EditBrand params={props.params} />
    </Suspense>
  );
}

async function EditBrand({ params }: { params: PageProps<"/brands/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const { canWrite } = await getCatalogAccess();
  const result = await adminFetch((api) =>
    api.GET("/api/v1/admin/brands/{id}", { params: { path: { id } } }),
  );
  if (result.kind !== "ok") return fallbackFor(result, `/brands/${id}`, "this brand");
  return (
    <>
      <PageHeader title={result.data.name ?? "Brand"} />
      {/* Keyed by version so "Reload" (router.refresh) remounts the form with fresh values. */}
      <BrandForm key={`${id}-${result.data.version}`} brand={result.data} readOnly={!canWrite} />
    </>
  );
}
