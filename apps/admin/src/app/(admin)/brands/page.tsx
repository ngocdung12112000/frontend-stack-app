import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  Badge,
  Button,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@stackshop/ui";
import { adminFetch } from "@/lib/admin-api";
import { fallbackFor, PageHeader } from "@/components/page-states";
import { WriteOnly } from "@/components/write-only";

export const metadata: Metadata = { title: "Brands" };

export default function BrandsPage() {
  return (
    <>
      <PageHeader
        title="Brands"
        actions={
          <Suspense fallback={null}>
            <WriteOnly>
              <Button asChild>
                <Link href="/brands/new">
                  <Plus aria-hidden="true" /> New brand
                </Link>
              </Button>
            </WriteOnly>
          </Suspense>
        }
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <BrandList />
      </Suspense>
    </>
  );
}

async function BrandList() {
  await connection();
  const result = await adminFetch((api) => api.GET("/api/v1/admin/brands"));
  if (result.kind !== "ok") return fallbackFor(result, "/brands", "brands");
  if (result.data.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <p className="font-medium">No brands yet.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a brand to assign it to products.
        </p>
      </div>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Slug</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {result.data.map((b) => (
          <TableRow key={b.id}>
            <TableCell>
              <Link
                href={`/brands/${b.id}`}
                className="font-medium underline-offset-4 hover:underline"
              >
                {b.name}
              </Link>
            </TableCell>
            <TableCell className="font-mono text-xs">{b.slug}</TableCell>
            <TableCell>
              <Badge variant={b.isActive ? "success" : "outline"}>
                {b.isActive ? "Active" : "Inactive"}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
