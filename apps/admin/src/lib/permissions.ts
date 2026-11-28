import { isStaff, type SessionUser } from "@stackshop/auth";

/** Permission that gates EVERY admin catalog endpoint (perm:catalog:write). */
export const CATALOG_WRITE = "catalog:write";

export function hasPermission(user: Pick<SessionUser, "permissions"> | null, permission: string) {
  return !!user && user.permissions.includes(permission);
}

/** Nav is hidden by permission; the API still enforces it (a Support user gets 403s). */
export function canWriteCatalog(user: Pick<SessionUser, "permissions" | "roles"> | null) {
  return !!user && (hasPermission(user, CATALOG_WRITE) || user.roles.includes("Admin"));
}

/** F01 AC-8: only Admin and Support roles may use the back-office. */
export { isStaff };
