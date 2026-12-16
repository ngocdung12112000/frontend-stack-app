import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { parseSearchState } from "@/lib/search-state";
import type { SearchResult } from "@/lib/search-state";
import { SearchResults } from "./search-results";

const result: SearchResult = {
  items: [
    {
      id: "1",
      slug: "iphone-15",
      name: "iPhone 15",
      brandName: "Apple",
      price: 198.99,
      currency: "USD",
    },
  ],
  total: 30,
  page: 1,
  pageSize: 24,
  facets: {
    brands: [
      { value: "Apple", count: 7 },
      { value: "Samsung", count: 5 },
    ],
    price: [{ from: 100, to: 200, count: 12 }],
    rating: [
      { from: 3, count: 0 },
      { from: 4, count: 0 },
    ],
  },
  suggestion: null,
};

const view = (query: Record<string, string>, data: SearchResult = result) =>
  render(<SearchResults state={parseSearchState(query)} result={data} />);

describe("SearchResults", () => {
  it("shows products linking to their page", () => {
    view({});
    expect(screen.getByRole("link", { name: "iPhone 15" })).toHaveAttribute("href", "/p/iphone-15");
  });

  it("F04 AC-3: with a brand selected the other brands stay, with counts", () => {
    view({ brand: "Apple" });
    expect(screen.getAllByRole("link", { name: "Samsung (5)" })[0]).toHaveAttribute(
      "href",
      "/search?brand=Apple&brand=Samsung",
    );
    expect(screen.getAllByRole("link", { name: "Apple (7)" })[0]).toHaveAttribute(
      "href",
      "/search",
    );
  });

  it("offers a removable chip per active filter", () => {
    view({ q: "phone", brand: "Apple" });
    expect(screen.getByRole("link", { name: "Remove filter Apple" })).toHaveAttribute(
      "href",
      "/search?q=phone",
    );
  });

  it("paginates and keeps the filters", () => {
    view({ q: "phone" });
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/search?q=phone&page=2",
    );
  });

  it("hides the rating filter while no product is rated", () => {
    view({});
    expect(screen.queryByText("Rating")).not.toBeInTheDocument();
  });

  it("US-04.5: suggests a spelling when nothing is found", () => {
    view({ q: "mcbok" }, { ...result, items: [], total: 0, suggestion: "macbook" });
    expect(screen.getByRole("link", { name: "macbook" })).toHaveAttribute(
      "href",
      "/search?q=macbook",
    );
  });
});
