import { describe, expect, it } from "vitest";
import { adjustStockSchema } from "./inventory";

const valid = { sku: "A-1", warehouseId: "MAIN", delta: -2, reason: "Shrinkage", note: "" };

describe("F05 adjust stock form", () => {
  it("accepts a signed whole number with a reason", () => {
    expect(adjustStockSchema.safeParse(valid).success).toBe(true);
  });

  it.each([0, 1.5, Number.NaN, 2_000_000])("rejects a change of %s", (delta) => {
    expect(adjustStockSchema.safeParse({ ...valid, delta }).success).toBe(false);
  });

  it("rejects an unknown reason and a note over 500 characters", () => {
    expect(adjustStockSchema.safeParse({ ...valid, reason: "Gift" }).success).toBe(false);
    expect(adjustStockSchema.safeParse({ ...valid, note: "x".repeat(501) }).success).toBe(false);
  });
});
