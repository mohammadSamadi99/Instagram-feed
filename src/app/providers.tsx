"use client";

import { useState, useEffect, type ReactNode } from "react";
import { Provider as ReduxProvider } from "react-redux";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { makeStore, type AppStore } from "@/lib/store";
import { loadCartState, hydrate } from "@/modules/cart";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          const status = (error as { status?: number })?.status;
          if (status && status >= 400 && status < 500) return false;
          return failureCount < 3;
        },
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 30_000),
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  if (typeof window === "undefined") return makeQueryClient();
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  // useState initializer runs once per mount — idiomatic way to create a stable
  // store without triggering the React Compiler ref-during-render lint rule.
  const [store] = useState<AppStore>(makeStore);

  // Hydrate cart from localStorage after the first client render so the server
  // and client both start from the same empty-cart snapshot, avoiding the SSR
  // hydration mismatch that occurs when preloadedState reads localStorage
  // during store creation.
  useEffect(() => {
    const saved = loadCartState();
    if (saved) store.dispatch(hydrate(saved));
  }, [store]);

  return (
    <QueryClientProvider client={queryClient}>
      <ReduxProvider store={store}>{children}</ReduxProvider>
    </QueryClientProvider>
  );
}
