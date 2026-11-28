// @vitest-environment node
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeJwt } from "@stackshop/auth/testing";
import { base, problem, sampleProduct, tokenPair } from "@/mocks/handlers";
import { server } from "@/mocks/server";

const jar = vi.hoisted(() => ({ store: new Map<string, string>(), set: vi.fn() }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    set: jar.set,
    get: (name: string) => (jar.store.has(name) ? { value: jar.store.get(name) } : undefined),
  }),
  headers: async () => new Headers({ host: "localhost:3001" }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));

import { loginAction } from "./(auth)/login/actions";
import {
  changeStatusAction,
  updateDetailsAction,
  upsertVariantAction,
} from "./(admin)/products/actions";
import { deleteBrandAction } from "./(admin)/brands/actions";

const api = (path: string) => `${base}/api/v1${path}`;
const creds = { email: "staff@example.com", password: "Passw0rd!" };

beforeEach(() => {
  jar.store.clear();
  jar.set.mockClear();
  jar.store.set("at", makeJwt({ role: "Admin", perm: ["catalog:write"] }));
});

describe("admin loginAction (F01 AC-8)", () => {
  it("F01_AC8_Admin_GetsSessionAndLandsOnProducts", async () => {
    await expect(loginAction(creds)).rejects.toThrow("NEXT_REDIRECT:/products");
    expect(jar.set.mock.calls.map((c) => c[0])).toEqual(["at", "rt"]);
  });

  it("F01_AC8_Support_IsAllowedIn", async () => {
    server.use(
      http.post(api("/auth/login"), () =>
        HttpResponse.json({ ...tokenPair("Support"), user: { roles: ["Support"] } }),
      ),
    );
    await expect(loginAction(creds, "/brands")).rejects.toThrow("NEXT_REDIRECT:/brands");
  });

  it("F01_AC8_Customer_IsNotAuthorised_TokensRevoked_CookiesCleared", async () => {
    let revoked = false;
    server.use(
      http.post(api("/auth/login"), () =>
        HttpResponse.json({ ...tokenPair("Customer"), user: { roles: ["Customer"] } }),
      ),
      http.post(api("/auth/logout"), () => {
        revoked = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const result = await loginAction(creds);
    expect(result).toMatchObject({ ok: false, code: "NOT_AUTHORISED" });
    expect(result.formError).toMatch(/not authorised/i);
    expect(revoked).toBe(true);
    // No session cookie was written; the clear operation expires at/rt/rf.
    const written = jar.set.mock.calls.filter((c) => (c[1] as string) !== "");
    expect(written).toHaveLength(0);
    expect(jar.set.mock.calls.map((c) => c[0])).toEqual(["at", "rt", "rf"]);
    expect(jar.set.mock.calls.every((c) => (c[2] as { maxAge: number }).maxAge === 0)).toBe(true);
  });

  it("F01_AC8_RoleWithBothCustomerAndSupport_IsAllowed", async () => {
    server.use(
      http.post(api("/auth/login"), () =>
        HttpResponse.json({ ...tokenPair(["Customer", "Support"]), user: { roles: [] } }),
      ),
    );
    await expect(loginAction(creds)).rejects.toThrow("NEXT_REDIRECT:/products");
  });
});

describe("admin mutations send If-Match (BR-08, AC-3)", () => {
  const details = {
    name: "Aurora",
    slug: "",
    description: "d",
    brandId: "",
    categoryIds: [],
    primaryCategoryId: "",
    tags: "a, b",
    seo: { title: "", description: "" },
    attributes: { ram: 16 },
  };

  it("F03_AC3_UpdateDetails_SendsQuotedVersionAndBearerToken", async () => {
    let seen: { ifMatch: string | null; auth: string | null; body: unknown } | null = null;
    server.use(
      http.put(api("/admin/products/:id"), async ({ request }) => {
        seen = {
          ifMatch: request.headers.get("if-match"),
          auth: request.headers.get("authorization"),
          body: await request.json(),
        };
        return HttpResponse.json({ ...sampleProduct, version: 4 }, { headers: { etag: '"4"' } });
      }),
    );
    const result = await updateDetailsAction("p1", 3, details);
    expect(result.ok && result.data?.version).toBe(4);
    expect(seen).toMatchObject({ ifMatch: '"3"' });
    expect((seen as unknown as { auth: string }).auth).toMatch(/^Bearer /);
    expect((seen as unknown as { body: { tags: string[] } }).body.tags).toEqual(["a", "b"]);
  });

  it("F03_AC3_StaleVersion_Returns412CodeForTheConflictDialog", async () => {
    server.use(
      http.put(api("/admin/products/:id"), () => problem(412, "CATALOG_VERSION_MISMATCH")),
    );
    const result = await updateDetailsAction("p1", 2, details);
    expect(result).toMatchObject({ ok: false, code: "CATALOG_VERSION_MISMATCH" });
    expect(result.formError).toMatch(/someone else/i);
  });

  it("F03_428_MissingIfMatch_MapsToAFriendlyBugMessage", async () => {
    server.use(
      http.put(api("/admin/products/:id"), () => problem(428, "CATALOG_IF_MATCH_REQUIRED")),
    );
    const result = await updateDetailsAction("p1", 2, details);
    expect(result.code).toBe("CATALOG_IF_MATCH_REQUIRED");
    expect(result.formError).toMatch(/bug/i);
  });

  it("F03_AC5_AttributeErrors_MapToFieldNamesWithDot", async () => {
    server.use(
      http.put(api("/admin/products/:id"), () =>
        problem(400, "CATALOG_INVALID_ATTRIBUTES", {
          errors: { "attributes.ram": ["must be a number"] },
        }),
      ),
    );
    const result = await updateDetailsAction("p1", 3, details);
    expect(result.fieldErrors).toEqual({ "attributes.ram": ["must be a number"] });
  });

  it("F03_AC1_PublishRequirements_422_KeepsKeyedErrors", async () => {
    server.use(
      http.post(api("/admin/products/:id/publish"), () =>
        problem(422, "CATALOG_PUBLISH_REQUIREMENTS_NOT_MET", {
          errors: { images: ["At least one image is required."], variants: ["x"] },
        }),
      ),
    );
    const result = await changeStatusAction("p1", 3, "publish");
    expect(result.code).toBe("CATALOG_PUBLISH_REQUIREMENTS_NOT_MET");
    expect(Object.keys(result.fieldErrors ?? {})).toEqual(["images", "variants"]);
  });

  it("F03_AC2_DuplicateSku_409_ShowsFriendlyMessage", async () => {
    server.use(
      http.put(api("/admin/products/:id/variants/:sku"), () => problem(409, "CATALOG_SKU_TAKEN")),
    );
    const result = await upsertVariantAction("p1", 3, {
      sku: "dup-1",
      options: {},
      price: 5,
      compareAtPrice: null,
      weightG: 0,
      isActive: true,
    });
    expect(result.formError).toMatch(/already used/i);
  });

  it("F03_Variant_ServerRevalidates_NoApiCallForInvalidInput", async () => {
    server.use(
      http.put(api("/admin/products/:id/variants/:sku"), () => {
        throw new Error("must not be called");
      }),
    );
    const result = await upsertVariantAction("p1", 3, {
      sku: "x",
      options: {},
      price: 0,
      compareAtPrice: null,
      weightG: 0,
      isActive: true,
    });
    expect(result.ok).toBe(false);
  });

  it("F03_Support_Without_CatalogWrite_Gets403FriendlyMessage", async () => {
    server.use(http.put(api("/admin/products/:id"), () => new HttpResponse(null, { status: 403 })));
    const result = await updateDetailsAction("p1", 3, details);
    expect(result).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(result.formError).toMatch(/catalog:write/);
  });

  it("F03_BrandInUse_409_ExplainsDeactivation", async () => {
    server.use(http.delete(api("/admin/brands/:id"), () => problem(409, "CATALOG_BRAND_IN_USE")));
    const result = await deleteBrandAction("b1", 1);
    expect(result.formError).toMatch(/deactivate/i);
  });

  it("F03_ExpiredSession_Surfaces_SESSION_EXPIRED", async () => {
    server.use(http.put(api("/admin/products/:id"), () => new HttpResponse(null, { status: 401 })));
    expect((await updateDetailsAction("p1", 3, details)).code).toBe("SESSION_EXPIRED");
  });
});
