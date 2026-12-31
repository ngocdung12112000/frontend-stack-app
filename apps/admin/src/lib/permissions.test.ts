import { describe, expect, it } from "vitest";
import {
  canReadCatalog,
  canWriteCatalog,
  hasPermission,
  isStaff,
  canReadInventory,
  canWriteInventory,
} from "./permissions";

const user = (roles: string[], permissions: string[] = []) => ({ roles, permissions });

describe("role and permission checks", () => {
  it("F01_AC8_OnlyAdminAndSupportAreStaff", () => {
    expect(isStaff(user(["Admin"]))).toBe(true);
    expect(isStaff(user(["Support"]))).toBe(true);
    expect(isStaff(user(["Customer"]))).toBe(false);
    expect(isStaff(user([]))).toBe(false);
    expect(isStaff(null)).toBe(false);
  });

  it("F01_AC8_NavIsHiddenByPermission_SupportWithoutCatalogWriteSeesNothing", () => {
    expect(canWriteCatalog(user(["Support"], []))).toBe(false);
    expect(canWriteCatalog(user(["Support"], ["catalog:write"]))).toBe(true);
    expect(canWriteCatalog(user(["Admin"], []))).toBe(true);
    expect(canWriteCatalog(null)).toBe(false);
  });

  it("F03_AC8_SupportWithCatalogRead_CanSeeButNotWrite", () => {
    const support = user(["Support"], ["catalog:read"]);
    expect(canReadCatalog(support)).toBe(true);
    expect(canWriteCatalog(support)).toBe(false);
  });

  it("F03_AC8_ReadIsGrantedByWriteOrAdminRole_NotByTheSupportRoleAlone", () => {
    expect(canReadCatalog(user(["Admin"], []))).toBe(true);
    expect(canReadCatalog(user(["Support"], ["catalog:write"]))).toBe(true);
    // A pre-catalog:read token for Support (no claim): nothing visible until they log in again.
    expect(canReadCatalog(user(["Support"], []))).toBe(false);
    expect(canReadCatalog(null)).toBe(false);
  });

  it("F01_Permission_MatchIsExact", () => {
    expect(hasPermission(user([], ["catalog:write"]), "catalog:write")).toBe(true);
    expect(hasPermission(user([], ["catalog:writer"]), "catalog:write")).toBe(false);
  });
});

describe("F05 inventory access", () => {
  const user = (permissions: string[], roles: string[] = ["Support"]) => ({ permissions, roles });

  it("lets Support read but not adjust", () => {
    expect(canReadInventory(user(["inventory:read"]))).toBe(true);
    expect(canWriteInventory(user(["inventory:read"]))).toBe(false);
  });

  it("lets inventory:write and Admin adjust, and nobody else", () => {
    expect(canWriteInventory(user(["inventory:write"]))).toBe(true);
    expect(canWriteInventory(user([], ["Admin"]))).toBe(true);
    expect(canReadInventory(user(["catalog:read"]))).toBe(false);
  });
});
