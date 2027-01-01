"use client";

import Link from "next/link";
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@stackshop/ui";
import { CartLines, CartSummary } from "./cart-lines";
import { useCart } from "./cart-provider";

export function CartDrawer() {
  const { open, setOpen } = useCart();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Your cart</SheetTitle>
          <SheetDescription>Items you added, with current prices.</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4">
          <CartLines acknowledge />
        </div>
        <SheetFooter>
          <CartSummary />
          <Button variant="outline" asChild>
            <Link href="/cart" onClick={() => setOpen(false)}>
              View cart page
            </Link>
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
