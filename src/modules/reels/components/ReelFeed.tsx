"use client";

import { useEffect, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useReelsFeed } from "../hooks/useReelsFeed";
import { useActiveReel } from "../hooks/useActiveReel";
import { useVideoWindow } from "../hooks/useVideoWindow";
import { ReelItem } from "./ReelItem";
import { VIRTUAL_OVERSCAN } from "../constants";
import { Spinner, Button } from "@/components/ui";

function FeedLoading() {
  return (
    <div className="relative h-dvh w-full overflow-hidden bg-black">
      <div className="absolute inset-0 animate-shimmer bg-[linear-gradient(90deg,transparent_0%,oklch(1_0_0/0.05)_50%,transparent_100%)] bg-size-[200%_100%]" />
      <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-black/20" />
      <div className="absolute bottom-28 right-3 flex flex-col items-center gap-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <div className="size-11 rounded-full bg-white/10" />
            <div className="h-2.5 w-7 rounded-full bg-white/10" />
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-4 pb-6">
        <div className="flex flex-col gap-2 pr-16">
          <div className="h-3 w-28 rounded-full bg-white/20" />
          <div className="h-3 w-52 rounded-full bg-white/10" />
          <div className="h-3 w-40 rounded-full bg-white/10" />
        </div>
        <div className="h-16 w-full rounded-(--radius-card) bg-white/10" />
      </div>
    </div>
  );
}

function FeedError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-ink-soft">Something went wrong loading the feed.</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}

function FeedEmpty() {
  return (
    <div className="flex h-dvh items-center justify-center px-6 text-center">
      <p className="text-ink-soft">No reels to show yet.</p>
    </div>
  );
}

export function ReelFeed() {
  const {
    reels,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useReelsFeed();

  const scrollRef = useRef<HTMLDivElement>(null);

  const { activeIndex, registerItem } = useActiveReel(reels.length);
  const { videoRole } = useVideoWindow(activeIndex);

  const virtualizer = useVirtualizer({
    count: reels.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () =>
      typeof window === "undefined" ? 800 : window.innerHeight,
    overscan: VIRTUAL_OVERSCAN,
  });

  // Infinite scroll: when the active reel nears the end, fetch the next page.
  // Guarded so a fast scroll doesn't fire duplicate fetchNextPage calls.
  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) return;
    if (activeIndex >= reels.length - 3) {
      fetchNextPage();
    }
  }, [
    activeIndex,
    reels.length,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  ]);

  if (isLoading) return <FeedLoading />;
  if (isError) return <FeedError onRetry={() => refetch()} />;
  if (reels.length === 0) return <FeedEmpty />;

  return (
    <div
      ref={scrollRef}
      className="no-scrollbar h-dvh snap-y snap-mandatory overflow-y-auto"
    >
      <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const reel = reels[virtualRow.index];
          return (
            <div
              key={reel.id}
              ref={registerItem(virtualRow.index)}
              className="absolute inset-x-0 top-0 snap-start snap-always"
              style={{
                height: virtualRow.size,
                transform: `translateY(${virtualRow.start}px)`,
              }}
            >
              <ReelItem reel={reel} videoRole={videoRole(virtualRow.index)} />
            </div>
          );
        })}
      </div>

      {isFetchingNextPage && (
        <div className="flex justify-center py-4">
          <Spinner className="size-6" />
        </div>
      )}
    </div>
  );
}
