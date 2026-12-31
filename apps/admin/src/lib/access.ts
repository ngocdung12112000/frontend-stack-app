import "server-only";
import { getCurrentUser } from "@stackshop/auth/server";
import {
  canReadCatalog,
  canReadInventory,
  canWriteCatalog,
  canWriteInventory,
} from "./permissions";

/**
 * Catalog access of the signed-in staff user, from the JWT claims (display only: the API
 * enforces catalog:read on GETs and catalog:write on mutations). Request-time data, so call it
 * inside a <Suspense> boundary.
 */
export async function getCatalogAccess() {
  const user = await getCurrentUser();
  return { canRead: canReadCatalog(user), canWrite: canWriteCatalog(user) };
}

export async function getInventoryAccess() {
  const user = await getCurrentUser();
  return { canRead: canReadInventory(user), canWrite: canWriteInventory(user) };
}
