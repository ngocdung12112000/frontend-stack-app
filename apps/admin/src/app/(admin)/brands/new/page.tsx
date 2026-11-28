import type { Metadata } from "next";
import { PageHeader } from "@/components/page-states";
import { BrandForm } from "@/components/entity-forms";

export const metadata: Metadata = { title: "New brand" };

export default function NewBrandPage() {
  return (
    <>
      <PageHeader title="New brand" />
      <BrandForm />
    </>
  );
}
