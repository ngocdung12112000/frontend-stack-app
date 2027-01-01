"use server";

import { z } from "zod";
import { cartMessage, MAX_QUANTITY, type CartResult } from "@/lib/cart";
import { addItem, removeItem, setQuantity } from "@/lib/cart-server";

// Server Actions are callable by anyone, so the arguments are checked again here.
const sku = z.string().min(1).max(64);
const invalid: CartResult = {
  ok: false,
  code: "CART_VALIDATION_FAILED",
  message: cartMessage("CART_VALIDATION_FAILED"),
};

export async function addToCartAction(item: string, quantity: number): Promise<CartResult> {
  const parsed = sku.safeParse(item);
  if (!parsed.success || !Number.isInteger(quantity) || quantity < 1) return invalid;
  return addItem(parsed.data, quantity);
}

export async function setQuantityAction(item: string, quantity: number): Promise<CartResult> {
  const parsed = sku.safeParse(item);
  if (!parsed.success || !Number.isInteger(quantity) || quantity < 0 || quantity > MAX_QUANTITY) {
    return invalid;
  }
  return setQuantity(parsed.data, quantity);
}

export async function removeFromCartAction(item: string): Promise<CartResult> {
  const parsed = sku.safeParse(item);
  return parsed.success ? removeItem(parsed.data) : invalid;
}
