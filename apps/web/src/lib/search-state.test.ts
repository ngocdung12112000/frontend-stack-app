import { describe, expect, it } from "vitest";
import { parseSearchState, searchHref, toApiQuery } from "./search-state";

describe("search state (F04: the URL is the state)", () => {
  it("reads every filter from the URL", () => {
    expect(
      parseSearchState({
        q: "  phone ",
        brand: ["Apple", "Samsung"],
        minPrice: "100",
        maxPrice: "900",
        rating: "4",
        sort: "price_asc",
        page: "3",
        category: "electronics",
      }),
    ).toEqual({
      q: "phone",
      category: "electronics",
      brands: ["Apple", "Samsung"],
      minPrice: 100,
      maxPrice: 900,
      rating: 4,
      sort: "price_asc",
      page: 3,
    });
  });

  it("drops junk instead of sending it to the API", () => {
    expect(
      parseSearchState({
        minPrice: "abc",
        maxPrice: "-5",
        rating: "9",
        sort: "sideways",
        page: "999",
        category: "../x",
      }),
    ).toEqual({ q: "", brands: [], sort: "relevance", page: 1 });
  });

  it("drops a price range that is upside down", () => {
    const state = parseSearchState({ minPrice: "900", maxPrice: "100" });
    expect(state.minPrice).toBeUndefined();
    expect(state.maxPrice).toBeUndefined();
  });

  it("builds a short URL and leaves defaults out", () => {
    expect(searchHref(parseSearchState({}))).toBe("/search");
    expect(searchHref(parseSearchState({ q: "áo thun", brand: "Nike", page: "2" }))).toBe(
      "/search?q=%C3%A1o+thun&brand=Nike&page=2",
    );
  });

  it("maps to the API query", () => {
    expect(toApiQuery(parseSearchState({ brand: "Apple", rating: "4" }))).toEqual({
      brand: ["Apple"],
      rating: 4,
      sort: "relevance",
      page: 1,
      pageSize: 24,
    });
  });

  it("reads attribute filters and writes them back", () => {
    const state = parseSearchState({ "attr.ram": ["16", "32"], "attr.bad key": "x" });
    expect(state.attributes).toEqual({ ram: ["16", "32"] });
    expect(searchHref(state)).toBe("/search?attr.ram=16&attr.ram=32");
    expect(toApiQuery(state)).toMatchObject({ "attr.ram": ["16", "32"] });
  });

  it("keeps the category in the path, not the query, on a category page", () => {
    const state = parseSearchState({ brand: "Apple" });
    expect(searchHref({ ...state, category: "laptops" }, "/c/laptops")).toBe(
      "/c/laptops?brand=Apple",
    );
  });

  it("asks the API to count the given attributes", () => {
    expect(toApiQuery(parseSearchState({}), ["ram"])).toMatchObject({ facet: ["ram"] });
    expect(toApiQuery(parseSearchState({}), [])).not.toHaveProperty("facet");
  });
});
