"use client";

import { Sheet, SheetContent, Button } from "@/components/ui";
import { formatPrice } from "@/lib/utils";
import { useCart } from "../hooks/useCart";
import { CartItem } from "./CartItem";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function CartDrawer({ open, onClose }: Props) {
  const { items, total, count, clear } = useCart();

  return (
    <Sheet open={open} onOpenChange={(o: boolean) => !o && onClose()}>
      <SheetContent side="right" aria-label="Shopping cart">
        <header className="flex items-center justify-between border-b border-border px-4 py-4">
          <h2 className="text-base font-bold text-ink">Your cart ({count})</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close cart"
          >
            Close
          </Button>
        </header>

        <div className="flex-1 divide-y divide-border/60 overflow-y-auto px-4">
          {items.length === 0 ? (
            <p className="py-12 text-center text-sm text-ink-soft">
              Your cart is empty.
            </p>
          ) : (
            items.map((item) => <CartItem key={item.id} item={item} />)
          )}
        </div>

        {items.length > 0 && (
          <footer className="border-t border-border px-4 py-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-ink-soft">Total</span>
              <span className="text-lg font-bold text-ink">
                {formatPrice(total)}
              </span>
            </div>
            <Button size="lg" fullWidth>
              Checkout
            </Button>
            <Button
              variant="ghost"
              size="sm"
              fullWidth
              onClick={clear}
              className="mt-2 text-ink-faint"
            >
              Clear cart
            </Button>
          </footer>
        )}
      </SheetContent>
    </Sheet>
  );
}
