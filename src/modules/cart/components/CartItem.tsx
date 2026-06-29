"use client";

import Image from "next/image";
import { formatPrice } from "@/lib/utils";

import { CartLineItem } from "../types";
import { useCart } from "../hooks/useCart";

export function CartItem({ item }: { item: CartLineItem }) {
  const { setQuantity, remove } = useCart();

  return (
    <div className="flex items-center gap-3 py-3">
      <Image
        src={item.image}
        alt={item.name}
        width={56}
        height={56}
        className="size-14 shrink-0 rounded-lg object-cover"
      />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
        <p className="text-sm text-ink-soft">{formatPrice(item.price)}</p>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setQuantity(item.id, item.quantity - 1)}
          className="grid size-7 place-items-center rounded-full bg-surface-elevated text-ink"
          aria-label="Decrease quantity"
        >
          −
        </button>
        <span className="w-5 text-center text-sm font-medium text-ink">
          {item.quantity}
        </span>
        <button
          onClick={() => setQuantity(item.id, item.quantity + 1)}
          className="grid size-7 place-items-center rounded-full bg-surface-elevated text-ink"
          aria-label="Increase quantity"
        >
          +
        </button>
      </div>

      <button
        onClick={() => remove(item.id)}
        className="ml-1 text-xs text-ink-faint hover:text-danger"
        aria-label="Remove item"
      >
        Remove
      </button>
    </div>
  );
}
