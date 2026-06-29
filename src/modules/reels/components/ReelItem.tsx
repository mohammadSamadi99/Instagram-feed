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
  const [heartFlash, setHeartFlash] = useState<HeartFlash | null>(null);
  const lastTapRef = useRef(0);
  const flashKeyRef = useRef(0);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear any pending flash timer on unmount so we don't setState on a dead component.
  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  const toggleLike = useCallback(() => setLiked((v) => !v), []);

  function handleTap(e: React.MouseEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button, a, input")) return;

    const now = Date.now();
    if (now - lastTapRef.current < DOUBLE_TAP_MS) {
      toggleLike();
      const rect = e.currentTarget.getBoundingClientRect();
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      setHeartFlash({
        key: ++flashKeyRef.current,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
      flashTimerRef.current = setTimeout(() => setHeartFlash(null), 650);
    }
    lastTapRef.current = now;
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
