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
});
