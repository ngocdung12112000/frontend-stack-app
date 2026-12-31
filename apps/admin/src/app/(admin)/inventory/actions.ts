"use server";

import type { InventoryComponents } from "@ngocdung12112000/api-client";
import type { ActionResult } from "@stackshop/auth";
import { validationFailure } from "@stackshop/auth/server";
import { adminCall } from "@/lib/admin-api";
import { adjustStockSchema, type AdjustStockInput } from "@/lib/schemas/inventory";

export async function adjustStockAction(
  input: AdjustStockInput,
): Promise<ActionResult<InventoryComponents["schemas"]["StockRow"]>> {
  const parsed = adjustStockSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { sku, warehouseId, delta, reason, note } = parsed.data;
  return adminCall((api) =>
    api.POST("/api/v1/admin/inventory/{sku}/adjust", {
      params: { path: { sku } },
      body: { warehouseId, delta, reason, note: note || null },
    }),
  );
}
