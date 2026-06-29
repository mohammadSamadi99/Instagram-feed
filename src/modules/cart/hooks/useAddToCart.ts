"use client";

import { useState } from "react";
import { useToast } from "@/components";
import { postAddToCart } from "../requests";

import { useCart } from "./useCart";
import type { CartProduct } from "../types";

/**
 * Optimistic add-to-cart with rollback.
 *
 * We dispatch the cart update immediately (UI feels instant), then confirm with
 * the mock API. If the call fails, we roll back to the exact pre-call state:
 * - Item was not in cart → remove it entirely.
 * - Item was already in cart → restore its previous quantity (not just remove).
 */
export function useAddToCart() {
  const { add, remove, setQuantity, items } = useCart();
  const { notify } = useToast();
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function addToCart(product: CartProduct) {
    if (!product.inStock) return;

    // Snapshot quantity BEFORE the optimistic update so we can restore precisely.
    const prevQuantity =
      items.find((item) => item.id === product.id)?.quantity ?? 0;

    // 1. Optimistic update.
    add(product);
    setPendingId(product.id);

    try {
      // 2. Confirm with the server.
      await postAddToCart(product.id);
      notify(`Added ${product.name}`);
    } catch {
      // 3. Rollback to exact pre-call state.
      if (prevQuantity === 0) {
        remove(product.id);
      } else {
        setQuantity(product.id, prevQuantity);
      }
      notify("Couldn't add to cart — please try again", "error");
    } finally {
      setPendingId(null);
    }
  }

  return { addToCart, pendingId };
}
