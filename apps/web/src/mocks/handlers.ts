import type { IdentityComponents } from "@ngocdung12112000/api-client";
import { http, HttpResponse } from "msw";
import type { ProductPage } from "@/lib/catalog";
import { categoryTree, laptopDetail, laptopsCategory, toCard } from "./catalog-fixtures";
import { makeJwt } from "@stackshop/auth/testing";

/** Handlers match the gateway paths the api-client calls (absolute URLs via API_BASE_URL). */
const base = process.env.API_BASE_URL || "http://localhost:5000";

type Schemas = IdentityComponents["schemas"];

export const emptyProductPage: ProductPage = { items: [], page: 1, pageSize: 8, totalCount: 0 };

export const mockUser: Schemas["UserSummary"] = {
  id: "0197a2b0-0000-7000-8000-000000000001",
  email: "ada@example.com",
  fullName: "Ada Lovelace",
  roles: ["Customer"],
};

export const mockProfile: Schemas["UserProfile"] = {
  ...mockUser,
  phone: null,
  emailConfirmed: true,
  status: "Active",
  permissions: ["orders:create"],
  createdAt: "2026-11-01T10:00:00Z",
};

export const mockSessions: Schemas["SessionDto"][] = [
  {
    familyId: "0197a2b0-0000-7000-8000-0000000000a1",
    userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/126",
    ip: "203.0.113.5",
    startedAt: "2026-11-24T08:00:00Z",
    lastUsedAt: "2026-11-24T09:00:00Z",
    expiresAt: "2026-12-01T08:00:00Z",
  },
];

/** Dev knob for API_MOCKING=enabled: MOCK_ACCESS_TTL_SECONDS=20 makes every token expire fast. */
const accessTtl = Number(process.env.MOCK_ACCESS_TTL_SECONDS) || 900;

export function mockTokenPair(overrides: Partial<Schemas["TokenPairResponse"]> = {}) {
  return {
    accessToken: makeJwt({ expiresInSeconds: accessTtl }),
    refreshToken: "refresh-token-1",
    expiresIn: accessTtl,
    ...overrides,
  } satisfies Schemas["TokenPairResponse"];
}

export function problem(status: number, code: string, extra: Record<string, unknown> = {}) {
  return HttpResponse.json(
    { type: "about:blank", title: code, status, code, ...extra },
    { status, headers: { "content-type": "application/problem+json" } },
  );
}

export const mockAddress: Schemas["AddressDto"] = {
  id: "0197a2b0-0000-7000-8000-0000000000b1",
  recipientName: "Ada Lovelace",
  phone: "+84901234567",
  line1: "1 Main St",
  line2: null,
  ward: null,
  district: null,
  city: "Hanoi",
  countryCode: "VN",
  postalCode: null,
  isDefault: true,
  createdAt: "2026-11-02T10:00:00Z",
  updatedAt: "2026-11-02T10:00:00Z",
};

export const identityHandlers = [
  http.get("*/api/inventory/availability", () => HttpResponse.json([])),
  http.get(`${base}/api/v1/addresses`, () => HttpResponse.json([mockAddress])),
  http.post(`${base}/api/v1/addresses`, async ({ request }) =>
    HttpResponse.json(
      {
        ...mockAddress,
        ...((await request.json()) as object),
        id: "0197a2b0-0000-7000-8000-0000000000b2",
      },
      { status: 201 },
    ),
  ),
  http.put(`${base}/api/v1/addresses/:id`, async ({ request, params }) =>
    HttpResponse.json({
      ...mockAddress,
      ...((await request.json()) as object),
      id: String(params.id),
    }),
  ),
  http.delete(`${base}/api/v1/addresses/:id`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${base}/api/v1/addresses/:id/default`, ({ params }) =>
    HttpResponse.json({ ...mockAddress, id: String(params.id), isDefault: true }),
  ),
  http.patch(`${base}/api/v1/users/me`, async ({ request }) =>
    HttpResponse.json({ ...mockProfile, ...((await request.json()) as object) }),
  ),
  http.delete(`${base}/api/v1/users/me`, () => new HttpResponse(null, { status: 202 })),
  http.post(`${base}/api/v1/auth/register`, () =>
    HttpResponse.json({ userId: mockUser.id } satisfies Schemas["RegisterResponse"], {
      status: 201,
    }),
  ),
  http.post(`${base}/api/v1/auth/login`, () =>
    HttpResponse.json({ ...mockTokenPair(), user: mockUser } satisfies Schemas["LoginResponse"]),
  ),
  http.post(`${base}/api/v1/auth/refresh`, () =>
    HttpResponse.json(mockTokenPair({ refreshToken: "refresh-token-2" })),
  ),
  http.post(`${base}/api/v1/auth/logout`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${base}/api/v1/auth/confirm-email`, () => new HttpResponse(null, { status: 204 })),
  http.post(
    `${base}/api/v1/auth/resend-confirmation`,
    () => new HttpResponse(null, { status: 204 }),
  ),
  http.post(`${base}/api/v1/auth/forgot-password`, () => new HttpResponse(null, { status: 202 })),
  http.post(`${base}/api/v1/auth/reset-password`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${base}/api/v1/auth/change-password`, () => new HttpResponse(null, { status: 204 })),
  http.get(`${base}/api/v1/users/me`, () => HttpResponse.json(mockProfile)),
  http.get(`${base}/api/v1/users/me/sessions`, () => HttpResponse.json(mockSessions)),
  http.delete(
    `${base}/api/v1/users/me/sessions/:familyId`,
    () => new HttpResponse(null, { status: 204 }),
  ),
];

export const catalogHandlers = [
  http.get(`${base}/api/v1/categories/tree`, () => HttpResponse.json(categoryTree)),
  http.get(`${base}/api/v1/categories/:slug`, ({ params }) =>
    params.slug === laptopsCategory.slug
      ? HttpResponse.json(laptopsCategory)
      : problem(404, "CATALOG_CATEGORY_NOT_FOUND"),
  ),
  http.get(`${base}/api/v1/products/:slug`, ({ params }) =>
    params.slug === laptopDetail.slug
      ? HttpResponse.json(laptopDetail)
      : problem(404, "CATALOG_PRODUCT_NOT_FOUND"),
  ),
  http.get(`${base}/api/v1/products`, ({ request }) => {
    const url = new URL(request.url);
    const category = url.searchParams.get("category");
    const page = Number(url.searchParams.get("page") ?? 1);
    const pageSize = Number(url.searchParams.get("pageSize") ?? 8);
    const items =
      !category || category === "laptops" || category === "electronics"
        ? [toCard(laptopDetail)]
        : [];
    return HttpResponse.json({
      items,
      page,
      pageSize,
      totalCount: items.length,
    } satisfies ProductPage);
  }),
];

export const handlers = [...catalogHandlers, ...identityHandlers];
