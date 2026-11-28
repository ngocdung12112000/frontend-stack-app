/** Pure helpers for resolving a product variant from an Option -> value selection. */
export type VariantLike = {
  sku?: string | null;
  options?: Record<string, string> | null;
  isActive?: boolean;
};
export type OptionLike = { name?: string | null; values?: string[] | null };
export type Selection = Record<string, string>;

/** Variant option keys are case-sensitive (backend contract). Returns the active variant whose options all match. */
export function resolveVariant<T extends VariantLike>(
  options: readonly OptionLike[],
  variants: readonly T[],
  selection: Selection,
): T | undefined {
  const names = options.map((o) => o.name ?? "").filter(Boolean);
  if (names.length === 0) return variants.find((v) => v.isActive !== false);
  if (!names.every((n) => selection[n])) return undefined;
  return variants.find(
    (v) => v.isActive !== false && names.every((n) => v.options?.[n] === selection[n]),
  );
}

/** A value is available when some active variant carries it together with the other chosen values. */
export function isValueAvailable<T extends VariantLike>(
  variants: readonly T[],
  selection: Selection,
  optionName: string,
  value: string,
): boolean {
  const others = Object.entries(selection).filter(([k]) => k !== optionName);
  return variants.some(
    (v) =>
      v.isActive !== false &&
      v.options?.[optionName] === value &&
      others.every(([k, val]) => v.options?.[k] === val),
  );
}

/** Preselect the first active variant so the page always shows a price. */
export function defaultSelection<T extends VariantLike>(
  options: readonly OptionLike[],
  variants: readonly T[],
): Selection {
  const first = variants.find((v) => v.isActive !== false);
  const selection: Selection = {};
  for (const o of options) {
    const name = o.name ?? "";
    const value = first?.options?.[name];
    if (name && value) selection[name] = value;
  }
  return selection;
}
