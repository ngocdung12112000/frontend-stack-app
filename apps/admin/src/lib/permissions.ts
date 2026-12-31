import { isStaff, type SessionUser } from "@stackshop/auth";

/** Gates the admin catalog GET endpoints (list + detail), granted to Admin and Support. */
export const CATALOG_READ = "catalog:read";
/** Gates every admin catalog mutation (create, update, publish, delete), Admin only. */
export const CATALOG_WRITE = "catalog:write";

type PermUser = Pick<SessionUser, "permissions" | "roles">;

export function hasPermission(user: Pick<SessionUser, "permissions"> | null, permission: string) {
  return !!user && user.permissions.includes(permission);
}

/** Admin can always write (and read); a token without the role or claim cannot. */
export function canWriteCatalog(user: PermUser | null) {
  return !!user && (hasPermission(user, CATALOG_WRITE) || user.roles.includes("Admin"));
}

/**
 * Nav and list/detail pages are visible with catalog:read, catalog:write or the Admin role.
 * Tokens issued before catalog:read existed carry neither claim for Support, so those users must
 * log in again. The API still enforces everything (a missing claim shows the friendly 403 panel).
 */
export function canReadCatalog(user: PermUser | null) {
  return !!user && (hasPermission(user, CATALOG_READ) || canWriteCatalog(user));
}

export const INVENTORY_READ = "inventory:read";
export const INVENTORY_WRITE = "inventory:write";

/** Adjusting stock (F05); the API enforces it too. */
export function canWriteInventory(user: PermUser | null) {
  return !!user && (hasPermission(user, INVENTORY_WRITE) || user.roles.includes("Admin"));
}

export function canReadInventory(user: PermUser | null) {
  return !!user && (hasPermission(user, INVENTORY_READ) || canWriteInventory(user));
}

/** F01 AC-8: only Admin and Support roles may use the back-office. */
export { isStaff };
