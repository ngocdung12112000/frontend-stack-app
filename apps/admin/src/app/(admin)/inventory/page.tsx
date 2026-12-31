import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  Badge,
  Button,
  Input,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  cn,
} from "@stackshop/ui";
import { AdjustStock } from "@/components/inventory/adjust-stock";
import { Pager } from "@/components/inventory/pager";
import { fallbackFor, PageHeader } from "@/components/page-states";
import { getInventoryAccess } from "@/lib/access";
import { adminFetch } from "@/lib/admin-api";

export const metadata: Metadata = { title: "Inventory" };

const PAGE_SIZE = 20;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default function InventoryPage(props: PageProps<"/inventory">) {
  return (
    <>
      <PageHeader
        title="Inventory"
        description="Stock per SKU and warehouse."
        actions={
          <Button asChild variant="outline">
            <Link href="/inventory/movements">Stock ledger</Link>
          </Button>
        }
      />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <StockList searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

function listHref(params: { q?: string; low?: boolean; page?: number }) {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.low) qs.set("tab", "low");
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const s = qs.toString();
  return s ? `/inventory?${s}` : "/inventory";
}

async function StockList({
  searchParams,
}: {
  searchParams: PageProps<"/inventory">["searchParams"];
}) {
  await connection();
  const sp = await searchParams;
  const q = first(sp.q)?.trim().slice(0, 100) || undefined;
  const low = first(sp.tab) === "low";
  const page = Math.max(1, Number.parseInt(first(sp.page) ?? "1", 10) || 1);

  const [stock, { canWrite }] = await Promise.all([
    adminFetch((api) =>
      api.GET("/api/v1/admin/inventory", {
        params: {
          query: { search: q, status: low ? "low" : undefined, page, pageSize: PAGE_SIZE },
        },
      }),
    ),
    getInventoryAccess(),
  ]);
  if (stock.kind !== "ok") return fallbackFor(stock, listHref({ q, low, page }), "inventory");

  const items = stock.data.items ?? [];
  const total = Number(stock.data.totalCount ?? 0);
  const tab = (active: boolean) =>
    cn(
      "rounded-full border px-3 py-1 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
      active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
    );

  return (
    <div className="grid gap-4">
      <nav aria-label="Stock views" className="flex gap-2">
        <Link href={listHref({ q })} aria-current={!low || undefined} className={tab(!low)}>
          All
        </Link>
        <Link
          href={listHref({ q, low: true })}
          aria-current={low || undefined}
          className={tab(low)}
        >
          Low stock
        </Link>
      </nav>

      <form method="get" role="search" aria-label="Search stock" className="flex gap-2">
        {low && <input type="hidden" name="tab" value="low" />}
        <Input name="q" defaultValue={q} placeholder="SKU or product name" aria-label="Search" />
        <Button type="submit">Search</Button>
      </form>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">
            {q || low ? "No stock matches this view." : "No stock rows yet."}
          </p>
          {!q && !low && (
            <p className="mt-1 text-sm text-muted-foreground">
              Rows appear when products are created or the inventory is synced with the catalog.
            </p>
          )}
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {total} row{total === 1 ? "" : "s"}
          </p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Warehouse</TableHead>
                <TableHead className="text-right">On hand</TableHead>
                <TableHead className="text-right">Reserved</TableHead>
                <TableHead className="text-right">Available</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((row) => {
                const sku = row.sku ?? "";
                const warehouseId = row.warehouseId ?? "";
                return (
                  <TableRow key={`${sku}-${warehouseId}`}>
                    <TableCell>
                      <div className="font-mono text-xs">{sku}</div>
                      <div className="text-sm text-muted-foreground">{row.productName}</div>
                    </TableCell>
                    <TableCell>{warehouseId}</TableCell>
                    <TableCell className="text-right">{row.onHand}</TableCell>
                    <TableCell className="text-right">{row.reserved}</TableCell>
                    <TableCell className="text-right">
                      {row.isLow && (
                        <Badge variant="warning" className="mr-2">
                          Low
                        </Badge>
                      )}
                      {row.available}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {canWrite && (
                          <AdjustStock
                            sku={sku}
                            warehouseId={warehouseId}
                            available={Number(row.available ?? 0)}
                          />
                        )}
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/inventory/movements?sku=${encodeURIComponent(sku)}`}>
                            History<span className="sr-only"> of {sku}</span>
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <Pager
            page={page}
            totalPages={Math.ceil(total / PAGE_SIZE)}
            href={(p) => listHref({ q, low, page: p })}
          />
        </>
      )}
    </div>
  );
}
