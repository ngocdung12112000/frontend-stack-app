import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Card, CardContent } from "@stackshop/ui";
import { AddressBook, type AddressView } from "@/components/account/address-book";
import { refreshUrl } from "@stackshop/auth";
import { createAuthedApi } from "@stackshop/auth/server";

export const metadata: Metadata = { title: "Addresses" };

export default function AddressesPage() {
  return (
    <Suspense fallback={<AddressesSkeleton />}>
      <Addresses />
    </Suspense>
  );
}

function AddressesSkeleton() {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label="Loading addresses">
      <div className="h-10 w-1/2 animate-pulse rounded-md bg-muted/40" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-44 animate-pulse rounded-xl border bg-muted/40" />
        <div className="h-44 animate-pulse rounded-xl border bg-muted/40" />
      </div>
    </div>
  );
}

async function Addresses() {
  await connection();
  let result;
  try {
    result = await createAuthedApi().GET("/api/v1/addresses");
  } catch {
    return <AddressesError />;
  }
  if (result.response.status === 401) redirect(refreshUrl("/account/addresses"));
  if (!result.data) return <AddressesError />;

  const addresses: AddressView[] = result.data.map((a) => ({
    id: a.id ?? "",
    recipientName: a.recipientName ?? "",
    phone: a.phone ?? "",
    line1: a.line1 ?? "",
    line2: a.line2 ?? "",
    ward: a.ward ?? "",
    district: a.district ?? "",
    city: a.city ?? "",
    countryCode: a.countryCode ?? "",
    postalCode: a.postalCode ?? "",
    isDefault: !!a.isDefault,
  }));
  return <AddressBook addresses={addresses} />;
}

function AddressesError() {
  return (
    <Card>
      <CardContent role="alert">
        We could not load your addresses right now. Please refresh the page to try again.
      </CardContent>
    </Card>
  );
}
