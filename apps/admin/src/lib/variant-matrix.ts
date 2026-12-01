export type MatrixOption = { name: string; values: string[] };

export type MatrixRow = {
  /** Option name -> value. Keys are case-sensitive and must equal the product option names. */
  options: Record<string, string>;
  sku: string;
  price: string;
  compareAtPrice: string;
  weightG: string;
  isActive: boolean;
  /** true once the variant exists on the server (upsert) */
  saved: boolean;
};

export type ExistingVariant = {
  sku?: string | null;
  options?: Record<string, string> | null;
  price?: number;
  compareAtPrice?: number | null;
  weightG?: number;
  isActive?: boolean;
};

/** Stable key for an option combination. */
export function comboKey(options: Record<string, string>, names: readonly string[]): string {
  return JSON.stringify(names.map((n) => options[n] ?? null));
}

/** Cartesian product of option values, in option order. No options -> one empty combination. */
export function cartesian(options: readonly MatrixOption[]): Record<string, string>[] {
  return options.reduce<Record<string, string>[]>(
    (acc, option) =>
      acc.flatMap((combo) => option.values.map((value) => ({ ...combo, [option.name]: value }))),
    [{}],
  );
}

/** Suggests a valid SKU (A-Z 0-9 . _ -) from a prefix and the chosen option values. */
export function suggestSku(prefix: string, values: readonly string[]): string {
  const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, "");
  const parts = [clean(prefix), ...values.map((v) => clean(v).slice(0, 6))].filter(Boolean);
  let sku = parts.join("-").slice(0, 64);
  if (sku.length < 2) sku = `${sku}X`.padEnd(2, "X");
  return sku;
}

/**
 * Builds the SKU matrix (US-03.6): one row per option combination. Combinations that already
 * exist keep their saved data; new ones get a suggested SKU and the defaults. Existing
 * variants whose combination is no longer in the matrix are kept at the end, so removing an
 * option value never silently drops a saved variant (the API refuses with OPTIONS_IN_USE).
 */
export function generateVariantMatrix(
  options: readonly MatrixOption[],
  existing: readonly ExistingVariant[],
  defaults: { skuPrefix: string; price?: string; weightG?: string },
): MatrixRow[] {
  const names = options.map((o) => o.name);
  const byCombo = new Map(existing.map((v) => [comboKey(v.options ?? {}, names), v]));
  const usedSkus = new Set(existing.map((v) => (v.sku ?? "").toUpperCase()));
  const matched = new Set<string>();

  const rows: MatrixRow[] = cartesian(options).map((combo) => {
    const key = comboKey(combo, names);
    const found = byCombo.get(key);
    if (found) {
      matched.add(key);
      return {
        options: combo,
        sku: found.sku ?? "",
        price: String(found.price ?? ""),
        compareAtPrice: found.compareAtPrice == null ? "" : String(found.compareAtPrice),
        weightG: String(found.weightG ?? 0),
        isActive: found.isActive !== false,
        saved: true,
      };
    }
    let sku = suggestSku(
      defaults.skuPrefix,
      names.map((n) => combo[n] ?? ""),
    );
    for (let n = 2; usedSkus.has(sku); n++)
      sku = `${suggestSku(
        defaults.skuPrefix,
        names.map((x) => combo[x] ?? ""),
      )}-${n}`;
    usedSkus.add(sku);
    return {
      options: combo,
      sku,
      price: defaults.price ?? "",
      compareAtPrice: "",
      weightG: defaults.weightG ?? "0",
      isActive: true,
      saved: false,
    };
  });

  for (const v of existing) {
    const key = comboKey(v.options ?? {}, names);
    if (matched.has(key)) continue;
    rows.push({
      options: v.options ?? {},
      sku: v.sku ?? "",
      price: String(v.price ?? ""),
      compareAtPrice: v.compareAtPrice == null ? "" : String(v.compareAtPrice),
      weightG: String(v.weightG ?? 0),
      isActive: v.isActive !== false,
      saved: true,
    });
  }
  return rows;
}

/** Row strings -> numbers for the variant schema. Empty/invalid numbers become NaN so zod reports them. */
export function rowToVariantInput(row: MatrixRow) {
  const num = (s: string) => (s.trim() === "" ? Number.NaN : Number(s));
  return {
    sku: row.sku,
    options: row.options,
    price: num(row.price),
    compareAtPrice: row.compareAtPrice.trim() === "" ? null : num(row.compareAtPrice),
    weightG: num(row.weightG),
    isActive: row.isActive,
  };
}
