import type { Metadata } from "next";
import { Suspense } from "react";
import { ForbiddenPanel, PageHeader } from "@/components/page-states";
import { getCatalogAccess } from "@/lib/access";
import { BrandForm } from "@/components/entity-forms";

export const metadata: Metadata = { title: "New brand" };

export default function NewBrandPage() {
  return (
    <>
      <PageHeader title="New brand" />
      <Suspense fallback={null}>
        <NewBrand />
      </Suspense>
    </>
  );
}

async function NewBrand() {
  const { canWrite } = await getCatalogAccess();
  return canWrite ? <BrandForm /> : <ForbiddenPanel />;
}
