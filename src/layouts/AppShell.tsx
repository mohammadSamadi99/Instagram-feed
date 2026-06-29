"use client";

import { useState, type ReactNode } from "react";

import { CartBadge, CartDrawer } from "@/modules/cart";
import { ErrorBoundary, ToastProvider } from "@/components";

/**
 * App shell. Holds the cart-drawer open state and overlays a fixed header on top
 * of the full-screen feed. The cart badge reads the store directly, so the feed
 * never has to thread cart props down — the "avoid prop drilling" requirement.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <ToastProvider>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-3">
        <h1 className="pointer-events-auto text-lg font-bold tracking-tight text-ink drop-shadow">
          Reels
        </h1>
        <div className="pointer-events-auto">
          <CartBadge onClick={() => setCartOpen(true)} />
        </div>
      </header>

      <ErrorBoundary>
        <main>{children}</main>
      </ErrorBoundary>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </ToastProvider>
  );
}
