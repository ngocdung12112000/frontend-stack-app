import type { InventoryComponents } from "@ngocdung12112000/api-client";

export type Availability = InventoryComponents["schemas"]["Availability"];

/** The API accepts at most this many SKUs per call. */
export const MAX_AVAILABILITY_SKUS = 100;

export function stockLabel(a: Availability): {
  text: string;
  tone: "success" | "warning" | "destructive";
} {
  if (a.status === "Out") return { text: "Out of stock", tone: "destructive" };
  if (a.status === "Low")
    return { text: a.available ? `Only ${a.available} left` : "Low stock", tone: "warning" };
  return { text: "In stock", tone: "success" };
}
