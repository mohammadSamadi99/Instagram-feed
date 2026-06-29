"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ReelVideo } from "./ReelVideo";
import { ReelActions } from "./ReelActions";
import { ProductCard } from "./ProductCard";
import { HeartIcon } from "@/components/icons";
import { DOUBLE_TAP_MS } from "../constants";
import type { Reel } from "../types";

interface Props {
  reel: Reel;
  videoRole: "active" | "preload" | "none";
}

interface HeartFlash {
  key: number;
  x: number;
  y: number;
}

export function ReelItem({ reel, videoRole }: Props) {
  const [liked, setLiked] = useState(false);
  const [paused, setPaused] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [heartFlash, setHeartFlash] = useState<HeartFlash | null>(null);
  const lastTapRef = useRef(0);
  const flashKeyRef = useRef(0);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const singleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
    };
  }, []);

  // Resume playback when this reel becomes active again (scroll back or first mount).
  useEffect(() => {
    if (videoRole === "active") setPaused(false);
  }, [videoRole]);

  const toggleLike = useCallback(() => setLiked((v) => !v), []);

  function handleTap(e: React.MouseEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button, a, input")) return;

    const now = Date.now();
    const isDoubleTap = now - lastTapRef.current < DOUBLE_TAP_MS;
    lastTapRef.current = now;

    if (isDoubleTap) {
      // Cancel the pending single-tap action so it doesn't fire after the double-tap.
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      toggleLike();
      const rect = e.currentTarget.getBoundingClientRect();
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      setHeartFlash({
        key: ++flashKeyRef.current,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
      flashTimerRef.current = setTimeout(() => setHeartFlash(null), 650);
    } else {
      // Wait the double-tap window before committing to a single-tap action.
      singleTapTimerRef.current = setTimeout(() => {
        singleTapTimerRef.current = null;
        if (videoRole === "active") setPaused((p) => !p);
      }, DOUBLE_TAP_MS);
    }
  }

  return (
    <div
      className="relative size-full overflow-hidden bg-black"
      onClick={handleTap}
    >
      <ReelVideo
        videoUrl={reel.videoUrl}
        posterUrl={reel.posterUrl}
        role={videoRole}
        paused={paused}
        interrupted={commentsOpen}
      />

      {/* Legibility gradient */}
      <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-black/20" />

      {/* Double-tap heart flash */}
      {heartFlash && (
        <div
          key={heartFlash.key}
          className="pointer-events-none absolute z-20 animate-heart-pop"
          style={{ left: heartFlash.x, top: heartFlash.y }}
        >
          <HeartIcon filled className="size-24 drop-shadow-lg" />
        </div>
      )}

      {/* Right action rail */}
      <div className="absolute bottom-28 right-3 z-10">
        <ReelActions
          reelId={reel.id}
          likeCount={reel.likeCount}
          commentCount={reel.commentCount}
          liked={liked}
          onToggleLike={toggleLike}
          commentsOpen={commentsOpen}
          onCommentsOpenChange={setCommentsOpen}
        />
      </div>

      {/* Bottom content: author, caption, product */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-3 p-4 pb-6">
        <div className="pr-16">
          <p className="text-sm font-semibold text-ink">{reel.author}</p>
          <p className="mt-1 line-clamp-2 text-sm text-ink-soft">
            {reel.description}
          </p>
        </div>
        <ProductCard product={reel.product} />
      </div>
    </div>
  );
}
