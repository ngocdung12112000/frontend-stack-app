import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SiteHeader } from "./site-header";

// The category menu is an async Server Component (data fetch): covered in mega-menu.test.tsx.
vi.mock("./category-menu", () => ({
  CategoryMenu: () => null,
  MobileNavWithCategories: () => null,
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe("SiteHeader", () => {
  it("renders brand, main navigation and cart link", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "StackShop" })).toHaveAttribute("href", "/");
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).toHaveTextContent("Shop");
    expect(screen.getByRole("link", { name: /cart/i })).toHaveAttribute("href", "/cart");
  });
});
