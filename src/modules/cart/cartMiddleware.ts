import type { Middleware } from "@reduxjs/toolkit";

import { CartState } from "./types";

const STORAGE_KEY = "reels.cart.v1";

/** Read persisted cart (client-only; safe to call during store creation). */
export function loadCartState(): CartState | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return undefined;
    return JSON.parse(raw) as CartState;
  } catch {
    return undefined;
  }
}

/**
 * Persist cart on every cart.* action. Debounced so rapid quantity changes
 * don't thrash localStorage. localStorage is the durable source of truth;
 * the store is hydrated from it at boot (same pattern as prev challenge's auth).
 */
export const cartPersistMiddleware: Middleware = (store) => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  return (next) => (action) => {
    const result = next(action);

    if (
      typeof window !== "undefined" &&
      typeof (action as { type?: string }).type === "string" &&
      (action as { type: string }).type.startsWith("cart/")
    ) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          const state = store.getState() as { cart: CartState };
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart));
        } catch {
          // storage full / unavailable — non-fatal
        }
      }, 250);
    }

    return result;
  };
};
