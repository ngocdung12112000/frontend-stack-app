import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  Badge,
  Button,
  NativeSelect,
  Input,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  formatMoney,
} from "@stackshop/ui";
import { adminFetch } from "@/lib/admin-api";
import { fallbackFor, PageHeader } from "@/components/page-states";
import { WriteOnly } from "@/components/write-only";

export const metadata: Metadata = { title: "Products" };

const STATUSES = ["Draft", "Published", "Archived"] as const;
const PAGE_SIZE = 20;
const STATUS_VARIANT = { Draft: "secondary", Published: "success", Archived: "outline" } as const;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default function ProductsPage(props: PageProps<"/products">) {
  return (
    <>
      <PageHeader
        title="Products"
        description="Drafts, published and archived products."
        actions={
          <Suspense fallback={null}>
            <WriteOnly>
              <Button asChild>
                <Link href="/products/new">
                  <Plus aria-hidden="true" /> New product
                </Link>
              </Button>
            </WriteOnly>
          </Suspense>
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <ProductList searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

function listHref(params: { status?: string; q?: string; category?: string; page?: number }) {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.q) qs.set("q", params.q);
  if (params.category) qs.set("category", params.category);
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const s = qs.toString();
  return s ? `/products?${s}` : "/products";
}

async function ProductList({
  searchParams,
}: {
  searchParams: PageProps<"/products">["searchParams"];
}) {
  await connection(); // the API client generates random ids: request time only
  const sp = await searchParams;
  const rawStatus = first(sp.status);
  const status = STATUSES.find((s) => s === rawStatus);
  const q = first(sp.q)?.trim().slice(0, 100) || undefined;
  const category = first(sp.category)?.trim().slice(0, 100) || undefined;
  const page = Math.max(1, Number.parseInt(first(sp.page) ?? "1", 10) || 1);

  const [products, categories] = await Promise.all([
    adminFetch((api) =>
      api.GET("/api/v1/admin/products", {
        params: { query: { status, q, category, page, pageSize: PAGE_SIZE } },
      }),
    ),
    adminFetch((api) => api.GET("/api/v1/admin/categories")),
  ]);

  if (products.kind !== "ok")
    return fallbackFor(products, listHref({ status, q, category, page }), "products");

  const items = products.data.items ?? [];
  const totalCount = products.data.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil((totalCount ?? 0) / PAGE_SIZE));

  return (
    <div className="grid gap-4">
      {/* Filters live in the URL: a plain GET form works without JS and is bookmarkable. */}
      <form
        method="get"
        className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_10rem_14rem_auto]"
        role="search"
        aria-label="Filter products"
      >
        <div className="grid gap-1">
          <label htmlFor="f-q" className="text-sm font-medium">
            Search
          </label>
          <Input id="f-q" name="q" defaultValue={q} placeholder="Name or SKU" />
        </div>
        <div className="grid gap-1">
          <label htmlFor="f-status" className="text-sm font-medium">
            Status
          </label>
          <NativeSelect id="f-status" name="status" defaultValue={status ?? ""}>
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-1">
          <label htmlFor="f-category" className="text-sm font-medium">
            Category
          </label>
          <NativeSelect id="f-category" name="category" defaultValue={category ?? ""}>
            <option value="">All</option>
            {categories.kind === "ok" &&
              categories.data.map((c) => (
                <option key={c.id} value={c.slug ?? ""}>
                  {"  ".repeat(Math.max(0, (c.level ?? 1) - 1))}
                  {c.name}
                </option>
              ))}
          </NativeSelect>
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit">Filter</Button>
          {(status || q || category) && (
            <Button asChild variant="ghost">
              <Link href="/products">Clear</Link>
            </Button>
          )}
        </div>
      </form>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">
            {status || q || category ? "No products match these filters." : "No products yet."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {status || q || category ? (
              <Link href="/products" className="underline">
                Clear the filters
              </Link>
            ) : (
              "Create your first draft to get started."
            )}
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {totalCount} product{totalCount === 1 ? "" : "s"}
          </p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead className="text-right">From</TableHead>
                <TableHead className="text-right">Variants</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <Link
                      href={`/products/${p.id}`}
                      className="font-medium underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      {p.name}
                    </Link>
                    <div className="font-mono text-xs text-muted-foreground">{p.slug}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[p.status ?? "Draft"]}>{p.status}</Badge>
                  </TableCell>
                  <TableCell>{p.brandName ?? "-"}</TableCell>
                  <TableCell className="text-right">
                    {typeof p.minPrice === "number" ? formatMoney(p.minPrice, "USD") : "-"}
                  </TableCell>
                  <TableCell className="text-right">{p.variantCount}</TableCell>
                  <TableCell>
                    {p.updatedAt
                      ? new Intl.DateTimeFormat("en", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(p.updatedAt))
                      : ""}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {totalPages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-center gap-3">
              {page > 1 ? (
                <Button asChild variant="outline" size="sm">
                  <Link rel="prev" href={listHref({ status, q, category, page: page - 1 })}>
                    Previous
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled>
                  Previous
                </Button>
              )}
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              {page < totalPages ? (
                <Button asChild variant="outline" size="sm">
                  <Link rel="next" href={listHref({ status, q, category, page: page + 1 })}>
                    Next
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled>
                  Next
                </Button>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-3" role="status" aria-label="Loading products">
      <Skeleton className="h-20 w-full" />
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}
