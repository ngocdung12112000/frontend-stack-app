// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/mocks/server";
import { GET } from "./route";

const upstream = "http://localhost:5000/api/v1/search/autocomplete";
const call = (q: string) =>
  GET(new Request(`http://localhost:3000/api/search/autocomplete?q=${encodeURIComponent(q)}`));

describe("GET /api/search/autocomplete", () => {
  it("answers short input without calling the gateway", async () => {
    const res = await call("m");
    expect(await res.json()).toEqual({ products: [], categories: [], brands: [] });
  });

  it("forwards the trimmed text to the gateway", async () => {
    let seen: string | null = null;
    server.use(
      http.get(upstream, ({ request }) => {
        seen = new URL(request.url).searchParams.get("q");
        return HttpResponse.json({ products: [], categories: [], brands: [{ name: "Samsung" }] });
      }),
    );
    const res = await call("  sam ");
    expect(seen).toBe("sam");
    expect((await res.json()).brands).toEqual([{ name: "Samsung" }]);
  });

  it("answers 503 when search is down", async () => {
    server.use(http.get(upstream, () => HttpResponse.json({}, { status: 503 })));
    expect((await call("sam")).status).toBe(503);
  });

  it("names the suggested categories from the category tree", async () => {
    server.use(
      http.get(upstream, () =>
        HttpResponse.json({
          products: [],
          brands: [],
          categories: [{ slug: "gaming" }, { slug: "gone" }],
        }),
      ),
      http.get("http://localhost:5000/api/v1/categories/tree", () =>
        HttpResponse.json([
          {
            slug: "laptops",
            name: "Laptops",
            children: [{ slug: "gaming", name: "Gaming laptops" }],
          },
        ]),
      ),
    );
    expect((await (await call("gam")).json()).categories).toEqual([
      { slug: "gaming", name: "Gaming laptops" },
      { slug: "gone", name: "gone" },
    ]);
  });
});
