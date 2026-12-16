import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchCommand } from "./search-command";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const suggestions = {
  products: [{ slug: "smart-tv", name: "Smart TV Samsung 43 inch" }],
  categories: [{ slug: "electronics" }],
  brands: [{ name: "Samsung" }],
};

const openWith = (text: string) => {
  render(<SearchCommand />);
  fireEvent.keyDown(document, { key: "k", ctrlKey: true });
  const input = screen.getByRole("combobox");
  fireEvent.change(input, { target: { value: text } });
  return input;
};

describe("SearchCommand", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    push.mockClear();
  });

  it("opens with Ctrl+K", () => {
    render(<SearchCommand />);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("US-04.2: shows products, categories and brands after 2 characters", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(suggestions)),
    );
    openWith("sam");
    await waitFor(() => screen.getByRole("option", { name: /Smart TV Samsung/ }));
    expect(screen.getByRole("option", { name: /electronics/ })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /^Samsung/ })).toBeInTheDocument();
  });

  it("Enter searches for the typed text", () => {
    const input = openWith("áo thun");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/search?q=%C3%A1o+thun");
  });

  it("arrow down + Enter opens the highlighted product", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(suggestions)),
    );
    const input = openWith("sam");
    await waitFor(() => screen.getByRole("option", { name: /Smart TV Samsung/ }));
    fireEvent.keyDown(input, { key: "ArrowDown" }); // row 0 is "Search for …"
    fireEvent.keyDown(input, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/p/smart-tv");
  });
});
