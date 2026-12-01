import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/mocks/server";
import {
  getCategory,
  getCategoryTree,
  getProduct,
  getProducts,
  parsePage,
  parseSort,
} from "./catalog";

const base = "http://localhost:5000";

describe("catalog data layer", () => {
  it("F03_US031_CategoryTree_ReturnsRoots", async () => {
    const result = await getCategoryTree();
    expect(result.ok && result.data.map((c) => c.slug)).toEqual(["electronics", "books"]);
  });

  it("F03_PDP_UnknownSlug_ReportsNotFoundForNotFoundPage", async () => {
    const result = await getProduct("does-not-exist");
    expect(result).toMatchObject({ ok: false, notFound: true, code: "CATALOG_PRODUCT_NOT_FOUND" });
  });

  it("F03_PDP_ServerError_IsNotReportedAsNotFound", async () => {
    server.use(
      http.get(`${base}/api/v1/products/:slug`, () => HttpResponse.json({}, { status: 500 })),
    );
    expect(await getProduct("x")).toMatchObject({ ok: false, notFound: false });
  });

  it("F03_PDP_GatewayDown_DoesNotThrow", async () => {
    server.use(http.get(`${base}/api/v1/products/:slug`, () => HttpResponse.error()));
    expect(await getProduct("x")).toMatchObject({ ok: false, notFound: false });
  });

  it("F03_Category_Unknown_ReportsNotFound", async () => {
    expect(await getCategory("nope")).toMatchObject({ ok: false, notFound: true });
  });

  it("F03_Listing_PassesCategorySortAndPage", async () => {
    let seen = "";
    server.use(
      http.get(`${base}/api/v1/products`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({ items: [], page: 2, pageSize: 12, totalCount: 0 });
      }),
    );
    await getProducts({ category: "laptops", sort: "price_asc", page: 2, pageSize: 12 });
    const q = new URLSearchParams(seen);
    expect(q.get("category")).toBe("laptops");
    expect(q.get("sort")).toBe("price_asc");
    expect(q.get("page")).toBe("2");
  });

  it("F03_Listing_ParsesUntrustedSearchParams", () => {
    expect(parseSort("bogus")).toBe("newest");
    expect(parseSort("price_desc")).toBe("price_desc");
    expect(parsePage("0")).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage("3")).toBe(3);
  });
});
