import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { categoryTree } from "@/mocks/catalog-fixtures";
import { MegaMenu } from "./mega-menu";

describe("MegaMenu", () => {
  it("F03_US031_RootsWithoutChildren_AreLinks", () => {
    render(<MegaMenu categories={categoryTree} />);
    expect(screen.getByRole("link", { name: "Books" })).toHaveAttribute("href", "/c/books");
  });

  it("F03_US031_RootWithChildren_OpensPanelWithSubcategories", async () => {
    const user = userEvent.setup();
    render(<MegaMenu categories={categoryTree} />);
    await user.click(screen.getByRole("button", { name: /Electronics/ }));
    expect(await screen.findByRole("link", { name: "Laptops" })).toHaveAttribute(
      "href",
      "/c/laptops",
    );
    expect(screen.getByRole("link", { name: "All Electronics" })).toHaveAttribute(
      "href",
      "/c/electronics",
    );
  });

  it("F03_US031_EmptyTree_RendersNothing", () => {
    const { container } = render(<MegaMenu categories={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
