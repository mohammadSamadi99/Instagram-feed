import { useCallback } from "react";
import { MEDIA_WINDOW_RADIUS } from "../constants";

/**
 * The media window — separate from, and tighter than, the virtualization window.
 *
 * Virtualization (TanStack Virtual) decides which *containers* are in the DOM.
 * This decides which of those containers get a real <video> with a src. Only the
 * active reel +/- MEDIA_WINDOW_RADIUS do; everything else renders a poster image.
 * That's what keeps memory O(window) instead of O(feed) for a 50+ item feed.
 */
export function useVideoWindow(activeIndex: number) {
  const shouldMountVideo = useCallback(
    (index: number) => Math.abs(index - activeIndex) <= MEDIA_WINDOW_RADIUS,
    [activeIndex],
  );

  /** Active plays; in-window neighbors preload but stay paused. */
  const videoRole = useCallback(
    (index: number): "active" | "preload" | "none" => {
      if (index === activeIndex) return "active";
      if (Math.abs(index - activeIndex) <= MEDIA_WINDOW_RADIUS)
        return "preload";
      return "none";
    },
    [activeIndex],
  );

  return { shouldMountVideo, videoRole };
}
