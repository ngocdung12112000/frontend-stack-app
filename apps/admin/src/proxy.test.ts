// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { makeJwt } from "@stackshop/auth/testing";
import { config, proxy } from "./proxy";

const req = (path: string, at?: string) =>
  new NextRequest(`http://localhost:3001${path}`, { headers: at ? { cookie: `at=${at}` } : {} });

describe("admin proxy", () => {
  it("F01_AC8_EverythingExceptLogin_RequiresASession", () => {
    const res = proxy(req("/products?status=Draft"));
    const location = new URL(res.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("returnUrl")).toBe("/products?status=Draft");
  });

  it("F01_AC8_LoginPage_IsPublic", () => {
    expect(proxy(req("/login")).headers.get("location")).toBeNull();
  });

  it("F01_AC6_ExpiringToken_IsRefreshedWithReturnUrl", () => {
    const res = proxy(req("/categories", makeJwt({ expiresInSeconds: 10 })));
    const location = new URL(res.headers.get("location")!);
    expect(location.pathname).toBe("/api/auth/refresh");
    expect(location.searchParams.get("returnUrl")).toBe("/categories");
  });

  it("F01_ValidSession_PassesThrough", () => {
    const res = proxy(req("/products", makeJwt({ expiresInSeconds: 600, role: "Admin" })));
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("F01_Matcher_ExcludesApiRoutesAndAssets_AndSkipsPrefetches", () => {
    const [matcher] = config.matcher;
    expect(matcher?.source).toContain("(?!api/");
    expect(matcher?.missing).toEqual(
      expect.arrayContaining([expect.objectContaining({ key: "next-router-prefetch" })]),
    );
    const re = new RegExp(`^${matcher!.source}$`);
    expect(re.test("/products")).toBe(true);
    expect(re.test("/api/auth/refresh")).toBe(false);
    expect(re.test("/_next/static/x.js")).toBe(false);
  });
});
