import type { CatalogComponents, IdentityComponents } from "@ngocdung12112000/api-client";
import { http, HttpResponse } from "msw";
import { makeJwt } from "@stackshop/auth/testing";

/** Handlers match the gateway paths the api-client calls (absolute URLs via API_BASE_URL). */
export const base = process.env.API_BASE_URL || "http://localhost:5000";

type Identity = IdentityComponents["schemas"];
type Catalog = CatalogComponents["schemas"];

export function problem(status: number, code: string, extra: Record<string, unknown> = {}) {
  return HttpResponse.json(
    { type: "about:blank", title: code, status, code, ...extra },
    { status, headers: { "content-type": "application/problem+json" } },
  );
}

export const adminUser: Identity["UserSummary"] = {
  id: "0197a2b0-0000-7000-8000-0000000000aa",
  email: "admin@example.com",
  fullName: "Ada Admin",
  roles: ["Admin"],
};

export function tokenPair(roles: string | string[]) {
  return {
    accessToken: makeJwt({ role: roles, perm: ["catalog:write"] }),
    refreshToken: "refresh-token-1",
    expiresIn: 900,
  } satisfies Identity["TokenPairResponse"];
}

export const sampleProduct: Catalog["AdminProductDto"] = {
  id: "0197a2b0-0000-7000-8000-0000000000e1",
  slug: "aurora-laptop",
  name: "Aurora Laptop",
  status: "Draft",
  brand: { id: "b1", name: "Northwind", slug: "northwind" },
  categoryIds: ["c1"],
  primaryCategoryId: "c1",
  categoryPath: ["laptops"],
  description: "Fast",
  attributes: { ram: 16 },
  options: [{ name: "Color", values: ["Silver", "Black"] }],
  variants: [],
  images: [],
  tags: [],
  seo: {},
  currency: "USD",
  version: 3,
};

export const handlers = [
  http.post(`${base}/api/v1/auth/login`, () =>
    HttpResponse.json({
      ...tokenPair("Admin"),
      user: adminUser,
    } satisfies Identity["LoginResponse"]),
  ),
  http.post(`${base}/api/v1/auth/logout`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${base}/api/v1/auth/refresh`, () => HttpResponse.json(tokenPair("Admin"))),
];
