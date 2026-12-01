import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { categoryTree } from "@/mocks/catalog-fixtures";
import { MegaMenu } from "./mega-menu";

describe("MegaMenu", () => {
  it("F03_US031_AllRoots_CollapseIntoSingleCategoriesItem", async () => {
    const user = userEvent.setup();
    render(<MegaMenu categories={categoryTree} />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("link", { name: "Books" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Categories/ }));
    expect(await screen.findByRole("link", { name: "Books" })).toHaveAttribute("href", "/c/books");
    expect(screen.getByRole("link", { name: "Electronics" })).toHaveAttribute(
      "href",
      "/c/electronics",
    );
    expect(screen.getByRole("link", { name: "Laptops" })).toHaveAttribute("href", "/c/laptops");
  });

  it("F03_US031_EmptyTree_RendersNothing", () => {
    const { container } = render(<MegaMenu categories={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
