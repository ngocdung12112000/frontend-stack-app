import type { ReactNode } from "react";
import { getCatalogAccess } from "@/lib/access";

/** Renders children (New / Create controls) only for users with catalog:write. */
export async function WriteOnly({ children }: { children: ReactNode }) {
  const { canWrite } = await getCatalogAccess();
  return canWrite ? children : null;
}
