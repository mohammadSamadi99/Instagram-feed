"use client";

import Image from "next/image";
import { formatPrice } from "@/lib/utils";
import { useAddToCart, useCart } from "@/modules/cart";
import { Button } from "@/components/ui";

import type { Product } from "../types";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, pendingId } = useAddToCart();
  const { items } = useCart();

  const inCartQty = items.find((i) => i.id === product.id)?.quantity ?? 0;
  const isPending = pendingId === product.id;
  const outOfStock = !product.inStock;

  return (
    <div className="flex items-center gap-3 rounded-card border border-border/60 bg-surface/80 p-2.5 backdrop-blur">
      <Image
        src={product.image}
        alt={product.name}
        width={48}
        height={48}
        className="size-12 shrink-0 rounded-lg object-cover"
      />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">
          {product.name}
        </p>
        <p className="text-sm text-ink-soft">{formatPrice(product.price)}</p>
      </div>

      <Button
        size="sm"
        disabled={outOfStock || isPending}
        onClick={() => addToCart(product)}
        className="shrink-0"
      >
        {outOfStock
          ? "Out of stock"
          : isPending
            ? "Adding…"
            : inCartQty > 0
              ? `In cart (${inCartQty})`
              : "Add to cart"}
      </Button>
    </div>
  );
}
