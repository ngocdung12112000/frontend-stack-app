import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  Button,
  Input,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@stackshop/ui";
import { Pager } from "@/components/inventory/pager";
import { fallbackFor, PageHeader } from "@/components/page-states";
import { adminFetch } from "@/lib/admin-api";

export const metadata: Metadata = { title: "Stock ledger" };

const PAGE_SIZE = 20;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const when = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export default function MovementsPage(props: PageProps<"/inventory/movements">) {
  return (
    <>
      <PageHeader
        title="Stock ledger"
        description="Every stock change, newest first."
        actions={
          <Button asChild variant="outline">
            <Link href="/inventory">Back to inventory</Link>
          </Button>
        }
      />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Ledger searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

function ledgerHref(sku: string | undefined, page = 1) {
  const qs = new URLSearchParams();
  if (sku) qs.set("sku", sku);
  if (page > 1) qs.set("page", String(page));
  const s = qs.toString();
  return s ? `/inventory/movements?${s}` : "/inventory/movements";
}

async function Ledger({
  searchParams,
}: {
  searchParams: PageProps<"/inventory/movements">["searchParams"];
}) {
  await connection();
  const sp = await searchParams;
  const sku = first(sp.sku)?.trim().slice(0, 64) || undefined;
  const page = Math.max(1, Number.parseInt(first(sp.page) ?? "1", 10) || 1);

  const movements = await adminFetch((api) =>
    api.GET("/api/v1/admin/inventory/movements", {
      params: { query: { sku, page, pageSize: PAGE_SIZE } },
    }),
  );
  if (movements.kind !== "ok") return fallbackFor(movements, ledgerHref(sku, page), "the ledger");

  const items = movements.data.items ?? [];
  const total = Number(movements.data.totalCount ?? 0);

  return (
    <div className="grid gap-4">
      <form method="get" role="search" aria-label="Filter the ledger" className="flex gap-2">
        <Input name="sku" defaultValue={sku} placeholder="Exact SKU" aria-label="SKU" />
        <Button type="submit">Filter</Button>
        {sku && (
          <Button asChild variant="ghost">
            <Link href="/inventory/movements">Clear</Link>
          </Button>
        )}
      </form>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-10 text-center font-medium">
          No stock changes{sku ? ` for ${sku}` : " yet"}.
        </p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Warehouse</TableHead>
                <TableHead className="text-right">Change</TableHead>
                <TableHead className="text-right">On hand after</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>By</TableHead>
                <TableHead>Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="whitespace-nowrap">
                    {m.occurredAt ? when.format(new Date(m.occurredAt)) : ""}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{m.sku}</TableCell>
                  <TableCell>{m.warehouseId}</TableCell>
                  <TableCell className="text-right">
                    {Number(m.delta) > 0 ? `+${m.delta}` : m.delta}
                  </TableCell>
                  <TableCell className="text-right">{m.onHandAfter}</TableCell>
                  <TableCell>{m.reason}</TableCell>
                  <TableCell>{m.actorName}</TableCell>
                  <TableCell>{m.note ?? ""}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager
            page={page}
            totalPages={Math.ceil(total / PAGE_SIZE)}
            href={(p) => ledgerHref(sku, p)}
          />
        </>
      )}
    </div>
  );
}
