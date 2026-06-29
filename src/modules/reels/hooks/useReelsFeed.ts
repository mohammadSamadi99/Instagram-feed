import { useInfiniteQuery } from "@tanstack/react-query";
import { getReels } from "../requests";
import { PAGE_SIZE } from "../constants";
import type { Reel } from "../types";

/**
 * Owns the server state for the feed. TanStack Query gives caching, request
 * dedup (same key in-flight = one request), retries, and loading/error for free.
 * Pagination is cursor-based via getNextPageParam.
 */
export function useReelsFeed() {
  const query = useInfiniteQuery({
    queryKey: ["reels"],
    queryFn: ({ pageParam }) => getReels(pageParam, PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  // Flatten pages into a single list for the virtualizer.
  const reels: Reel[] =
    query.data?.pages.flatMap((page) => page.data) ?? [];

  return {
    reels,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
  };
}
