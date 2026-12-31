import { z } from "zod";

/** `Initial` is what the catalog sync records, so it is not offered in the form. */
export const ADJUST_REASONS = ["Restock", "Shrinkage", "Correction", "Return"] as const;

/** Shared by the adjust dialog and its Server Action. The inventory API stays the authority. */
export const adjustStockSchema = z.object({
  sku: z.string().min(1).max(64),
  warehouseId: z.string().min(1).max(20),
  delta: z
    .number({ error: "Enter how many units to add (+) or remove (-)" })
    .int("Use a whole number")
    .min(-1_000_000, "That is too many units")
    .max(1_000_000, "That is too many units")
    .refine((v) => v !== 0, "The change must not be zero"),
  reason: z.enum(ADJUST_REASONS),
  note: z.string().max(500, "Keep the note under 500 characters"),
});

export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
