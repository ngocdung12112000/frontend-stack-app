import { describe, expect, it } from "vitest";
import { canWriteCatalog, hasPermission, isStaff } from "./permissions";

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

  it("F01_Permission_MatchIsExact", () => {
    expect(hasPermission(user([], ["catalog:write"]), "catalog:write")).toBe(true);
    expect(hasPermission(user([], ["catalog:writer"]), "catalog:write")).toBe(false);
  });
});
