import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { CartProduct, CartLineItem, CartState } from "./types";

const initialState: CartState = { items: {} };

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addItem(state, action: PayloadAction<CartProduct>) {
      const product = action.payload;
      if (!product.inStock) return;

      const existing = state.items[product.id];
      if (existing) {
        existing.quantity += 1;
      } else {
        state.items[product.id] = { ...product, quantity: 1 };
      }
    },

    removeItem(state, action: PayloadAction<string>) {
      delete state.items[action.payload];
    },

    setQuantity(state, action: PayloadAction<{ id: string; quantity: number }>) {
      const { id, quantity } = action.payload;
      const item = state.items[id];
      if (!item) return;

      if (quantity <= 0) {
        delete state.items[id];
      } else {
        item.quantity = quantity;
      }
    },

    clearCart(state) {
      state.items = {};
    },

    /** Replace whole state — used to hydrate from localStorage at boot. */
    hydrate(_state, action: PayloadAction<CartState>) {
      return action.payload;
    },
  },
});

export const { addItem, removeItem, setQuantity, clearCart, hydrate } =
  cartSlice.actions;

export const cartReducer = cartSlice.reducer;

// --- Selectors ---

interface HasCart {
  cart: CartState;
}

const selectCartMap = (state: HasCart) => state.cart.items;

export const selectCartItems = createSelector(
  [selectCartMap],
  (items): CartLineItem[] => Object.values(items),
);

export const selectCartCount = createSelector([selectCartItems], (items) =>
  items.reduce((sum, item) => sum + item.quantity, 0),
);

export const selectCartTotal = createSelector([selectCartItems], (items) =>
  items.reduce((sum, item) => sum + item.price * item.quantity, 0),
);

/** Quantity of a given product in the cart (0 if absent). */
export const selectQuantityById = (state: HasCart, id: string): number =>
  state.cart.items[id]?.quantity ?? 0;
