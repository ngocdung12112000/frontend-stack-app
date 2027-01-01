import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@stackshop/ui";
import { CartLines, CartSummary } from "@/components/cart/cart-lines";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight">Your cart</h1>
      <div className="mt-4">
        <CartLines acknowledge />
      </div>
      <div className="mt-6 flex flex-col gap-3 border-t pt-6">
        <CartSummary />
        <Button variant="link" asChild className="self-start px-0">
          <Link href="/">Continue shopping</Link>
        </Button>
      </div>
    </div>
  );
}
