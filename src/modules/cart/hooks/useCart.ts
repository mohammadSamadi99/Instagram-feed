"use client";

import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import {
  addItem,
  removeItem,
  setQuantity,
  clearCart,
  selectCartItems,
  selectCartCount,
  selectCartTotal,
} from "../cartSlice";
import type { CartProduct } from "../types";

/** Single facade components use to read and mutate the cart. */
export function useCart() {
  const dispatch = useAppDispatch();

  const items = useAppSelector(selectCartItems);
  const count = useAppSelector(selectCartCount);
  const total = useAppSelector(selectCartTotal);

  const add = useCallback(
    (product: CartProduct) => dispatch(addItem(product)),
    [dispatch],
  );
  const remove = useCallback(
    (id: string) => dispatch(removeItem(id)),
    [dispatch],
  );
  const updateQuantity = useCallback(
    (id: string, quantity: number) => dispatch(setQuantity({ id, quantity })),
    [dispatch],
  );
  const clear = useCallback(() => dispatch(clearCart()), [dispatch]);

  return { items, count, total, add, remove, setQuantity: updateQuantity, clear };
}
