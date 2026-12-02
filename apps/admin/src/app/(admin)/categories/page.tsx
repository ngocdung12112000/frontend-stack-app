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

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader
        title="Categories"
        description="Up to 3 levels. Each category defines the attribute form for its products."
        actions={
          <Suspense fallback={null}>
            <WriteOnly>
              <Button asChild>
                <Link href="/categories/new">
                  <Plus aria-hidden="true" /> New category
                </Link>
              </Button>
            </WriteOnly>
          </Suspense>
        }
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <CategoryList />
      </Suspense>
    </>
  );
}

async function CategoryList() {
  await connection();
  const result = await adminFetch((api) => api.GET("/api/v1/admin/categories"));
  if (result.kind !== "ok") return fallbackFor(result, "/categories", "categories");
  if (result.data.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <p className="font-medium">No categories yet.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a category before adding products.
        </p>
      </div>
    );
  }
  // Tree order: sort by path so children follow their parent.
  const rows = [...result.data].sort((a, b) =>
    (a.path ?? []).join("/").localeCompare((b.path ?? []).join("/")),
  );
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Slug</TableHead>
          <TableHead className="text-right">Attributes</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((c) => (
          <TableRow key={c.id}>
            <TableCell style={{ paddingLeft: `${((c.level ?? 1) - 1) * 20 + 8}px` }}>
              <Link
                href={`/categories/${c.id}`}
                className="font-medium underline-offset-4 hover:underline"
              >
                {c.name}
              </Link>
            </TableCell>
            <TableCell className="font-mono text-xs">{c.slug}</TableCell>
            <TableCell className="text-right">{c.attributeSchema?.length ?? 0}</TableCell>
            <TableCell>
              <Badge variant={c.isActive ? "success" : "outline"}>
                {c.isActive ? "Active" : "Inactive"}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
