import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { parseSearchState, toApiQuery } from "@/lib/search-state";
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

  const ram = { key: "ram", label: "Memory", type: "number", unit: "GB" };
  const onCategory = (query: Record<string, string>, data: SearchResult = result) =>
    render(
      <SearchResults
        state={{ ...parseSearchState(query), category: "laptops" }}
        result={data}
        basePath="/c/laptops"
        attributes={[ram, { key: "touch", label: "Touch screen", type: "bool" }]}
      />,
    );
  const counted: SearchResult = {
    ...result,
    facets: {
      ...result.facets!,
      attributes: { ram: [{ value: "16", count: 3 }], touch: [{ value: "true", count: 1 }] },
    },
  };

  it("US-04.3: filters by the category's attributes, with labels, units and counts", () => {
    onCategory({}, counted);
    expect(screen.getAllByRole("link", { name: "16 GB (3)" })[0]).toHaveAttribute(
      "href",
      "/c/laptops?attr.ram=16",
    );
    expect(screen.getAllByRole("link", { name: "Yes (1)" })[0]).toHaveAttribute(
      "href",
      "/c/laptops?attr.touch=true",
    );
  });

  it("keeps a selected attribute value listed and removable when nothing matches it", () => {
    onCategory({ "attr.ram": "64" }, { ...counted, items: [], total: 0 });
    expect(screen.getAllByRole("link", { name: "64 GB (0)" })[0]).toHaveAttribute(
      "href",
      "/c/laptops",
    );
    expect(screen.getByRole("link", { name: "Remove filter Memory: 64 GB" })).toHaveAttribute(
      "href",
      "/c/laptops",
    );
  });

  it("has no chip for the category of a category page", () => {
    onCategory({});
    expect(screen.queryByRole("list", { name: "Active filters" })).not.toBeInTheDocument();
  });

  it("lists popular searches when nothing is found", () => {
    render(
      <SearchResults
        state={parseSearchState({ q: "zzz" })}
        result={{ ...result, items: [], total: 0 }}
        popular={["macbook air"]}
      />,
    );
    expect(screen.getByRole("link", { name: "macbook air" })).toHaveAttribute(
      "href",
      "/search?q=macbook+air",
    );
  });
});

describe("F05 in-stock filter", () => {
  it("offers 'In stock only' and keeps the other filters", () => {
    view({ q: "phone" });
    expect(screen.getAllByRole("link", { name: "In stock only" })[0]).toHaveAttribute(
      "href",
      "/search?q=phone&inStock=true",
    );
  });

  it("shows a chip that removes it, and sends it to the API", () => {
    view({ q: "phone", inStock: "true" });
    expect(screen.getByRole("link", { name: "Remove filter In stock" })).toHaveAttribute(
      "href",
      "/search?q=phone",
    );
    expect(toApiQuery(parseSearchState({ inStock: "true" }))).toMatchObject({ inStock: true });
    expect(toApiQuery(parseSearchState({ inStock: "no" }))).not.toHaveProperty("inStock");
  });
});
