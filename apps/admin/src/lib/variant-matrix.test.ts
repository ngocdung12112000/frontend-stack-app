import { describe, expect, it } from "vitest";
import { variantSchema } from "./schemas/catalog";
import {
  cartesian,
  comboKey,
  generateVariantMatrix,
  rowToVariantInput,
  suggestSku,
} from "./variant-matrix";

const options = [
  { name: "Color", values: ["Red", "Blue"] },
  { name: "Size", values: ["S", "M", "L"] },
];

describe("variant matrix generation (US-03.6)", () => {
  it("F03_US036_Cartesian_ProducesOneRowPerCombination", () => {
    const combos = cartesian(options);
    expect(combos).toHaveLength(6);
    expect(combos[0]).toEqual({ Color: "Red", Size: "S" });
    expect(combos[5]).toEqual({ Color: "Blue", Size: "L" });
  });

  it("F03_US036_NoOptions_YieldsASingleDefaultVariant", () => {
    const rows = generateVariantMatrix([], [], { skuPrefix: "mug" });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.options).toEqual({});
    expect(rows[0]?.sku).toBe("MUG");
  });

  it("F03_US036_NewRows_GetValidUniqueSuggestedSkus", () => {
    const rows = generateVariantMatrix(options, [], { skuPrefix: "aurora-laptop", price: "10" });
    const skus = rows.map((r) => r.sku);
    expect(new Set(skus).size).toBe(6);
    for (const row of rows) {
      expect(variantSchema.safeParse(rowToVariantInput({ ...row, price: "10" })).success).toBe(
        true,
      );
      expect(row.saved).toBe(false);
    }
    expect(skus[0]).toBe("AURORALAPTOP-RED-S");
  });

  it("F03_US036_ExistingVariants_KeepTheirDataAndSku", () => {
    const rows = generateVariantMatrix(
      options,
      [
        {
          sku: "KEEP-1",
          options: { Color: "Red", Size: "M" },
          price: 25.5,
          compareAtPrice: 30,
          weightG: 120,
          isActive: false,
        },
      ],
      { skuPrefix: "x" },
    );
    const kept = rows.find((r) => r.sku === "KEEP-1");
    expect(kept).toMatchObject({
      saved: true,
      price: "25.5",
      compareAtPrice: "30",
      weightG: "120",
      isActive: false,
    });
    expect(rows.filter((r) => r.saved)).toHaveLength(1);
    expect(rows).toHaveLength(6);
  });

  it("F03_US036_VariantsOutsideTheMatrix_AreKeptNotDropped", () => {
    const rows = generateVariantMatrix(
      [{ name: "Color", values: ["Red"] }],
      [{ sku: "OLD", options: { Color: "Green" }, price: 1 }],
      { skuPrefix: "x" },
    );
    expect(rows.map((r) => r.sku)).toContain("OLD");
  });

  it("F03_US036_OptionKeys_AreCaseSensitive", () => {
    const names = ["Color"];
    expect(comboKey({ Color: "Red" }, names)).not.toBe(comboKey({ color: "Red" }, names));
    const rows = generateVariantMatrix(
      [{ name: "Color", values: ["Red"] }],
      [{ sku: "LOWER", options: { color: "Red" }, price: 1 }],
      { skuPrefix: "x" },
    );
    // "color" (wrong case) does not match "Color": a new row is generated, the old one is kept apart.
    expect(rows.filter((r) => !r.saved)).toHaveLength(1);
  });

  it("F03_US036_SkuSuggestion_StaysWithinTheBackendPattern", () => {
    expect(suggestSku("Café / Déjà", ["Ex-Large", "x"])).toMatch(/^[A-Z0-9][A-Z0-9._-]{1,63}$/);
    expect(suggestSku("", [""])).toMatch(/^[A-Z0-9]{2}/);
  });
});

describe("variant schema (BR-02, BR-06)", () => {
  const ok = {
    sku: "abc-1",
    options: {},
    price: 10,
    compareAtPrice: null,
    weightG: 0,
    isActive: true,
  };

  it("F03_BR02_Sku_IsUppercasedAndValidated", () => {
    const parsed = variantSchema.safeParse(ok);
    expect(parsed.success && parsed.data.sku).toBe("ABC-1");
    expect(variantSchema.safeParse({ ...ok, sku: "a b" }).success).toBe(false);
  });

  it("F03_BR06_CompareAtPrice_MustBeGreaterThanPrice", () => {
    const bad = variantSchema.safeParse({ ...ok, compareAtPrice: 10 });
    expect(bad.success).toBe(false);
    expect(variantSchema.safeParse({ ...ok, compareAtPrice: 12.5 }).success).toBe(true);
  });

  it("F03_Money_RejectsZeroNegativeNaNAndThreeDecimals", () => {
    for (const price of [0, -1, Number.NaN, 1.234]) {
      expect(variantSchema.safeParse({ ...ok, price }).success).toBe(false);
    }
  });
});
