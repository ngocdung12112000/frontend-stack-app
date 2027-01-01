/** Client-safe cart types and texts. The gateway calls live in `cart-server.ts`. */
export type CartLineStatus = "Ok" | "OutOfStock" | "Unavailable";

export type CartLine = {
  sku: string;
  slug: string;
  name: string;
  variantLabel: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  status: CartLineStatus;
};

export type CartWarning = {
  code: string;
  sku: string;
  oldPrice?: number | null;
  newPrice?: number | null;
  quantity?: number | null;
};

export type Cart = {
  lines: CartLine[];
  subtotal: number;
  currency: string;
  itemCount: number;
  warnings: CartWarning[];
};

export type CartResult = { ok: true; cart: Cart } | { ok: false; code: string; message: string };

export const EMPTY_CART: Cart = {
  lines: [],
  subtotal: 0,
  currency: "USD",
  itemCount: 0,
  warnings: [],
};

/** Per line, F06 BR-01. */
export const MAX_QUANTITY = 10;

const MESSAGES: Record<string, string> = {
  CART_QUANTITY_LIMIT: `You can buy at most ${MAX_QUANTITY} of one item.`,
  CART_LINE_LIMIT: "Your cart is full.",
  CART_SKU_UNAVAILABLE: "This item cannot be bought right now.",
  CART_LINE_NOT_FOUND: "This item is no longer in your cart.",
  CART_UNAUTHORIZED: "Your session expired. Please sign in again.",
};

export function cartMessage(code: string, available?: number): string {
  if (code === "CART_INSUFFICIENT_STOCK") {
    return available ? `Only ${available} left in stock.` : "This item is out of stock.";
  }
  return MESSAGES[code] ?? "The cart is not available. Please try again.";
}

export function warningText(warning: CartWarning, money: (value: number) => string): string {
  switch (warning.code) {
    case "PRICE_CHANGED":
      return `The price changed from ${money(warning.oldPrice ?? 0)} to ${money(warning.newPrice ?? 0)}.`;
    case "OUT_OF_STOCK":
      return "Out of stock. It is not counted in the subtotal.";
    case "QUANTITY_REDUCED":
      return `Only ${warning.quantity} left, so the quantity was reduced.`;
    case "UNAVAILABLE":
      return "No longer sold. It is not counted in the subtotal.";
    case "STOCK_UNCHECKED":
      return "Stock could not be checked. We will check it again.";
    default:
      return "";
  }
}
