import { configureStore } from "@reduxjs/toolkit";

import { cartPersistMiddleware, cartReducer } from "@/modules/cart";

/**
 * Redux holds ONLY client state — here, the cart.
 * Server state (the reels feed) lives in TanStack Query.
 * This is the same partition as the previous challenge, but here the global
 * store is justified by need: cart logic is reducer-shaped and read in many
 * disconnected places (product card, header badge, cart drawer).
 *
 * Note: localStorage hydration is intentionally NOT done here. Doing it at
 * store-creation time causes an SSR/client hydration mismatch because the
 * server always starts with an empty cart while the client would start with
 * persisted items. Instead, Providers dispatches the `hydrate` action in a
 * useEffect after the first client render so both sides agree on the initial
 * snapshot.
 */
export function makeStore() {
  return configureStore({
    reducer: {
      cart: cartReducer,
    },
    middleware: (getDefault) => getDefault().concat(cartPersistMiddleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

export { useAppDispatch, useAppSelector, useAppStore } from "./hooks";
