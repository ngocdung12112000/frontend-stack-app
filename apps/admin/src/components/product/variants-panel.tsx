"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Input,
  Label,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@stackshop/ui";
import {
  deleteVariantAction,
  setOptionsAction,
  upsertVariantAction,
} from "@/app/(admin)/products/actions";
import { optionsSchema, variantSchema } from "@/lib/schemas/catalog";
import {
  generateVariantMatrix,
  comboKey,
  rowToVariantInput,
  type MatrixOption,
  type MatrixRow,
} from "@/lib/variant-matrix";
import type { AdminProduct, Mutate } from "./product-types";

type OptionDraft = { name: string; values: string };

const toDrafts = (product: AdminProduct): OptionDraft[] =>
  (product.options ?? []).map((o) => ({ name: o.name ?? "", values: (o.values ?? []).join(", ") }));

const parseValues = (text: string) => [
  ...new Set(
    text
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean),
  ),
];

function toMatrixOptions(product: AdminProduct): MatrixOption[] {
  return (product.options ?? []).map((o) => ({ name: o.name ?? "", values: o.values ?? [] }));
}

function buildRows(product: AdminProduct, previous: MatrixRow[] = []): MatrixRow[] {
  const options = toMatrixOptions(product);
  const names = options.map((o) => o.name);
  const fresh = generateVariantMatrix(options, product.variants ?? [], {
    skuPrefix: product.slug ?? "",
  });
  // Keep unsaved edits for combinations that are still in the matrix.
  const edited = new Map(
    previous.filter((r) => !r.saved).map((r) => [comboKey(r.options, names), r]),
  );
  return fresh.map((row) => (row.saved ? row : (edited.get(comboKey(row.options, names)) ?? row)));
}

/**
 * Options & Variants (US-03.6): define options (max 3, 20 values each), generate the SKU matrix
 * (cartesian product of values), edit price/compare-at/weight/active per row and upsert each
 * variant. Option names and values are case-sensitive and must match the variants exactly.
 */
export function VariantsPanel({ product, mutate }: { product: AdminProduct; mutate: Mutate }) {
  const [drafts, setDrafts] = useState<OptionDraft[]>(() => toDrafts(product));
  const [rows, setRows] = useState<MatrixRow[]>(() => buildRows(product));
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const names = (product.options ?? []).map((o) => o.name ?? "");

  const updateDraft = (i: number, patch: Partial<OptionDraft>) =>
    setDrafts((d) => d.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));

  function saveOptions() {
    setOptionsError(null);
    const parsed = optionsSchema.safeParse(
      drafts.map((d) => ({ name: d.name, values: parseValues(d.values) })),
    );
    if (!parsed.success) {
      setOptionsError(parsed.error.issues[0]?.message ?? "Check the options.");
      return;
    }
    startTransition(async () => {
      const result = await mutate((version) =>
        setOptionsAction(product.id as string, version, parsed.data),
      );
      if (result.ok && result.data) {
        setDrafts(toDrafts(result.data));
        setRows((prev) => buildRows(result.data as AdminProduct, prev));
      } else if (result.code !== "CATALOG_VERSION_MISMATCH") {
        setOptionsError(result.formError ?? "Could not save the options.");
      }
    });
  }

  const setRow = (index: number, patch: Partial<MatrixRow>) =>
    setRows((rs) => rs.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const rowKey = (row: MatrixRow, index: number) => row.sku || `row-${index}`;

  async function saveRow(index: number): Promise<boolean> {
    const row = rows[index];
    if (!row) return false;
    const key = rowKey(row, index);
    const parsed = variantSchema.safeParse(rowToVariantInput(row));
    if (!parsed.success) {
      setRowErrors((e) => ({ ...e, [key]: parsed.error.issues[0]?.message ?? "Invalid variant" }));
      return false;
    }
    const result = await mutate((version) =>
      upsertVariantAction(product.id as string, version, parsed.data),
    );
    if (result.ok) {
      setRowErrors((e) => {
        const { [key]: _removed, ...rest } = e;
        void _removed;
        return rest;
      });
      setRow(index, { saved: true, sku: parsed.data.sku });
      return true;
    }
    if (result.code !== "CATALOG_VERSION_MISMATCH") {
      const fieldMessage = Object.values(result.fieldErrors ?? {})[0]?.[0];
      setRowErrors((e) => ({
        ...e,
        [key]: [result.formError, fieldMessage].filter(Boolean).join(" ") || "Could not save",
      }));
    }
    return false;
  }

  function onSaveRow(index: number) {
    startTransition(async () => {
      await saveRow(index);
    });
  }

  function onSaveAllNew() {
    startTransition(async () => {
      for (let i = 0; i < rows.length; i++) {
        if (!rows[i]?.saved) {
          // Stop at the first failure so the error stays next to the row that caused it.
          if (!(await saveRow(i))) break;
        }
      }
    });
  }

  function onDeleteRow(index: number) {
    const row = rows[index];
    if (!row) return;
    if (!row.saved) {
      setRows((rs) => rs.filter((_, i) => i !== index));
      return;
    }
    if (confirmDelete !== row.sku) {
      setConfirmDelete(row.sku);
      return;
    }
    setConfirmDelete(null);
    startTransition(async () => {
      const result = await mutate((version) =>
        deleteVariantAction(product.id as string, version, row.sku),
      );
      if (result.ok && result.data) {
        setRows((prev) => buildRows(result.data as AdminProduct, prev));
      } else if (result.code !== "CATALOG_VERSION_MISMATCH") {
        setRowErrors((e) => ({ ...e, [row.sku]: result.formError ?? "Could not delete" }));
      }
    });
  }

  const hasUnsaved = rows.some((r) => !r.saved);

  return (
    <div className="grid gap-8">
      <section aria-labelledby="options-heading" className="grid gap-3">
        <div>
          <h2 id="options-heading" className="text-lg font-semibold">
            Options
          </h2>
          <p className="text-sm text-muted-foreground">
            Up to 3 options (for example Color, Size), each with up to 20 comma-separated values.
            Names and values are case-sensitive.
          </p>
        </div>
        {drafts.map((d, i) => (
          <div key={i} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[12rem_1fr_auto]">
            <div className="grid gap-1">
              <Label htmlFor={`opt-name-${i}`}>Option name</Label>
              <Input
                id={`opt-name-${i}`}
                value={d.name}
                onChange={(e) => updateDraft(i, { name: e.target.value })}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor={`opt-values-${i}`}>Values</Label>
              <Input
                id={`opt-values-${i}`}
                value={d.values}
                placeholder="Red, Blue, Green"
                onChange={(e) => updateDraft(i, { values: e.target.value })}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="self-end"
              aria-label={`Remove option ${d.name || i + 1}`}
              onClick={() => setDrafts((all) => all.filter((_, idx) => idx !== i))}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        ))}
        {optionsError && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{optionsError}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={drafts.length >= 3}
            onClick={() => setDrafts((d) => [...d, { name: "", values: "" }])}
          >
            <Plus aria-hidden="true" /> Add option
          </Button>
          <Button type="button" size="sm" onClick={saveOptions} disabled={pending}>
            Save options
          </Button>
        </div>
      </section>

      <section aria-labelledby="variants-heading" className="grid gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="variants-heading" className="text-lg font-semibold">
              Variants
            </h2>
            <p className="text-sm text-muted-foreground">
              One row per combination of option values. Save a row to create or update that SKU.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRows((prev) => buildRows(product, prev))}
            >
              Generate matrix
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!hasUnsaved || pending}
              onClick={onSaveAllNew}
            >
              Save all new
            </Button>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            No variants yet.{" "}
            {names.length === 0 ? "Save options (or none for a single variant) and" : ""} click{" "}
            <strong>Generate matrix</strong>.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {names.map((n) => (
                  <TableHead key={n}>{n}</TableHead>
                ))}
                <TableHead>SKU</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Compare-at</TableHead>
                <TableHead>Weight (g)</TableHead>
                <TableHead>Active</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, i) => {
                const key = rowKey(row, i);
                const label = row.sku || `row ${i + 1}`;
                return (
                  <TableRow key={`${key}-${i}`} data-testid="variant-row">
                    {names.map((n) => (
                      <TableCell key={n}>{row.options[n] ?? ""}</TableCell>
                    ))}
                    <TableCell>
                      <Input
                        aria-label={`SKU for ${label}`}
                        className="w-44 font-mono"
                        value={row.sku}
                        disabled={row.saved}
                        onChange={(e) => setRow(i, { sku: e.target.value.toUpperCase() })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        aria-label={`Price for ${label}`}
                        className="w-24"
                        inputMode="decimal"
                        value={row.price}
                        onChange={(e) => setRow(i, { price: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        aria-label={`Compare-at price for ${label}`}
                        className="w-24"
                        inputMode="decimal"
                        value={row.compareAtPrice}
                        onChange={(e) => setRow(i, { compareAtPrice: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        aria-label={`Weight in grams for ${label}`}
                        className="w-20"
                        inputMode="numeric"
                        value={row.weightG}
                        onChange={(e) => setRow(i, { weightG: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      <input
                        type="checkbox"
                        className="size-4"
                        aria-label={`Active: ${label}`}
                        checked={row.isActive}
                        onChange={(e) => setRow(i, { isActive: e.target.checked })}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {!row.saved && <Badge variant="warning">new</Badge>}
                        <Button
                          type="button"
                          size="sm"
                          disabled={pending}
                          onClick={() => onSaveRow(i)}
                        >
                          Save
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={confirmDelete === row.sku && row.saved ? "destructive" : "ghost"}
                          disabled={pending}
                          onClick={() => onDeleteRow(i)}
                          aria-label={`Delete ${label}`}
                        >
                          {confirmDelete === row.sku && row.saved ? (
                            "Confirm"
                          ) : (
                            <Trash2 aria-hidden="true" />
                          )}
                        </Button>
                      </div>
                      {rowErrors[key] && (
                        <p role="alert" className="mt-1 max-w-64 text-xs text-destructive">
                          {rowErrors[key]}
                        </p>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
