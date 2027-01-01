import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProductPurchase } from "@/components/catalog/product-purchase";
import type { Cart } from "@/lib/cart";
import { CartLines } from "./cart-lines";
import { CartButton, CartProvider } from "./cart-provider";

const actions = vi.hoisted(() => ({
  addToCartAction: vi.fn(),
  setQuantityAction: vi.fn(),
  removeFromCartAction: vi.fn(),
}));
vi.mock("@/app/cart-actions", () => actions);
// The real router object is stable between renders, so the mock has to be too.
vi.mock("next/navigation", () => {
  const router = { refresh: () => {} };
  return { usePathname: () => "/p/laptop", useRouter: () => router };
});

const cart: Cart = {
  currency: "USD",
  subtotal: 24,
  itemCount: 2,
  warnings: [{ code: "PRICE_CHANGED", sku: "A", oldPrice: 10, newPrice: 12 }],
  lines: [
    {
      sku: "A",
      slug: "laptop",
      name: "Laptop",
      variantLabel: "16 GB",
      imageUrl: null,
      unitPrice: 12,
      quantity: 2,
      lineTotal: 24,
      status: "Ok",
    },
  ],
};

const fetchMock = vi.fn(async () => Response.json(cart));

const product = {
  currency: "USD",
  options: [],
  variants: [{ sku: "A", price: 12, options: {}, isActive: true }],
};

describe("cart UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("shows the number of items on the header button", async () => {
    render(
      <CartProvider>
        <CartButton />
      </CartProvider>,
    );

    expect(await screen.findByRole("link", { name: "Cart, 2 items" })).toHaveAttribute(
      "href",
      "/cart",
    );
  });

  it("lists lines with their warnings and changes the quantity", async () => {
    actions.setQuantityAction.mockResolvedValue({ ok: true, cart: { ...cart, warnings: [] } });
    render(
      <CartProvider>
        <CartLines acknowledge />
      </CartProvider>,
    );

    expect(await screen.findByText("Laptop")).toBeInTheDocument();
    expect(screen.getByText("The price changed from $10.00 to $12.00.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Increase quantity of Laptop" }));

    expect(actions.setQuantityAction).toHaveBeenCalledWith("A", 3);
    expect(fetchMock).toHaveBeenCalledWith("/api/cart?acknowledge=true", expect.anything());
  });

  it("adds the selected variant from the product page", async () => {
    actions.addToCartAction.mockResolvedValue({ ok: true, cart: { ...cart, itemCount: 3 } });
    render(
      <CartProvider>
        <CartButton />
        <ProductPurchase {...product} />
      </CartProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Add to cart" }));

    expect(actions.addToCartAction).toHaveBeenCalledWith("A", 1);
    expect(await screen.findByRole("button", { name: "View cart" })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Cart, 3 items" })).toBeInTheDocument(),
    );
  });

  it("renews an expired session and still adds the item", async () => {
    actions.addToCartAction
      .mockResolvedValueOnce({ ok: false, code: "CART_UNAUTHORIZED", message: "expired" })
      .mockResolvedValueOnce({ ok: true, cart: { ...cart, itemCount: 3 } });
    render(
      <CartProvider>
        <ProductPurchase {...product} />
      </CartProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Add to cart" }));

    expect(await screen.findByRole("button", { name: "View cart" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/refresh?returnUrl=%2Fapi%2Fcart",
      expect.anything(),
    );
    expect(actions.addToCartAction).toHaveBeenCalledTimes(2);
  });

  it("says why an item could not be added", async () => {
    actions.addToCartAction.mockResolvedValue({
      ok: false,
      code: "CART_INSUFFICIENT_STOCK",
      message: "Only 3 left in stock.",
    });
    render(
      <CartProvider>
        <ProductPurchase {...product} />
      </CartProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Add to cart" }));

    expect(await screen.findByText("Only 3 left in stock.")).toBeInTheDocument();
  });
});
