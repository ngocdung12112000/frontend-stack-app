"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Alert, AlertDescription, Button, Input, Label } from "@stackshop/ui";
import { setImagesAction } from "@/app/(admin)/products/actions";
import { imagesSchema } from "@/lib/schemas/catalog";
import type { AdminProduct, Mutate } from "./product-types";

type Row = { url: string; alt: string };

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return [...list];
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}

/** Plain URL list (media upload arrives with F14). Order = display order; the first is the cover. */
export function ImagesPanel({ product, mutate }: { product: AdminProduct; mutate: Mutate }) {
  const [rows, setRows] = useState<Row[]>(() =>
    (product.images ?? []).map((i) => ({ url: i.url ?? "", alt: i.alt ?? "" })),
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const update = (i: number, patch: Partial<Row>) => {
    setSaved(false);
    setRows((r) => r.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  };

  function save() {
    setError(null);
    setSaved(false);
    const parsed = imagesSchema.safeParse(rows.map((r) => ({ url: r.url, alt: r.alt })));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the image URLs.");
      return;
    }
    startTransition(async () => {
      const result = await mutate((version) =>
        setImagesAction(product.id as string, version, parsed.data),
      );
      if (result.ok) setSaved(true);
      else if (result.code !== "CATALOG_VERSION_MISMATCH") {
        setError(result.formError ?? "Could not save the images.");
      }
    });
  }

  return (
    <div className="grid gap-4">
      <div>
        <h2 className="text-lg font-semibold">Images</h2>
        <p className="text-sm text-muted-foreground">
          Paste image URLs. Use the arrows to reorder; the first image is the cover. At least one
          image is required to publish.
        </p>
      </div>

      {rows.length === 0 && (
        <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
          No images yet.
        </p>
      )}

      <ol className="grid gap-3">
        {rows.map((row, i) => (
          <li
            key={i}
            className="grid gap-2 rounded-md border p-3 sm:grid-cols-[4rem_1fr_12rem_auto]"
          >
            {row.url ? (
              // eslint-disable-next-line @next/next/no-img-element -- admin preview of arbitrary admin-entered URLs
              <img src={row.url} alt="" className="size-16 rounded-md border object-cover" />
            ) : (
              <div className="size-16 rounded-md border bg-muted" aria-hidden="true" />
            )}
            <div className="grid gap-1">
              <Label htmlFor={`img-url-${i}`}>Image URL {i + 1}</Label>
              <Input
                id={`img-url-${i}`}
                value={row.url}
                placeholder="https://..."
                onChange={(e) => update(i, { url: e.target.value })}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor={`img-alt-${i}`}>Alt text</Label>
              <Input
                id={`img-alt-${i}`}
                value={row.alt}
                onChange={(e) => update(i, { alt: e.target.value })}
              />
            </div>
            <div className="flex items-end gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Move image ${i + 1} up`}
                disabled={i === 0}
                onClick={() => {
                  setSaved(false);
                  setRows((r) => moveItem(r, i, i - 1));
                }}
              >
                <ArrowUp aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Move image ${i + 1} down`}
                disabled={i === rows.length - 1}
                onClick={() => {
                  setSaved(false);
                  setRows((r) => moveItem(r, i, i + 1));
                }}
              >
                <ArrowDown aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove image ${i + 1}`}
                onClick={() => {
                  setSaved(false);
                  setRows((r) => r.filter((_, idx) => idx !== i));
                }}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
          </li>
        ))}
      </ol>

      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {saved && (
        <Alert variant="success" role="status">
          <AlertDescription>Images saved.</AlertDescription>
        </Alert>
      )}

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setRows((r) => [...r, { url: "", alt: "" }])}
        >
          <Plus aria-hidden="true" /> Add image
        </Button>
        <Button type="button" size="sm" onClick={save} disabled={pending} aria-busy={pending}>
          {pending ? "Saving..." : "Save images"}
        </Button>
      </div>
    </div>
  );
}
