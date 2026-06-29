"use client";

import { useCallback, useRef } from "react";

interface Options {
  onDismiss: () => void;
  /** Minimum drag distance (px) before releasing triggers dismiss. Default 80. */
  threshold?: number;
}

/**
 * Drag-to-dismiss for bottom sheets.
 *
 * Attaches to two elements:
 *  - `panelRef`  → the sheet panel whose transform we animate directly (no
 *                  React re-renders during drag = no jank)
 *  - `touchHandlers` → spread onto the drag-handle element
 *
 * On release:
 *  - dy > threshold → slides the panel fully off-screen, suppresses the
 *    Radix close animation (already animated), then calls onDismiss
 *  - dy ≤ threshold → snaps back with a spring-like transition
 */
export function useSwipeDown<T extends HTMLElement = HTMLElement>({
  onDismiss,
  threshold = 80,
}: Options) {
  const panelRef = useRef<T>(null);
  const startY = useRef(0);
  const active = useRef(false);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (pendingTimer.current) return;
    startY.current = e.touches[0].clientY;
    active.current = true;
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (!active.current || !panelRef.current) return;
    const dy = Math.max(0, e.touches[0].clientY - startY.current);
    panelRef.current.style.transition = "none";
    panelRef.current.style.transform = `translateY(${dy}px)`;
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!active.current) return;
      active.current = false;
      if (!panelRef.current) return;

      const dy = Math.max(0, e.changedTouches[0].clientY - startY.current);

      if (dy > threshold) {
        // Slide fully off-screen, then dismiss
        panelRef.current.style.transition = "transform 0.22s ease-in";
        panelRef.current.style.transform = "translateY(120%)";
        pendingTimer.current = setTimeout(() => {
          pendingTimer.current = null;
          if (panelRef.current) {
            // Suppress Radix's close animation — we already animated out
            panelRef.current.style.animation = "none";
          }
          onDismiss();
        }, 220);
      } else {
        // Snap back with spring easing
        panelRef.current.style.transition =
          "transform 0.3s cubic-bezier(0.32,0.72,0,1)";
        panelRef.current.style.transform = "";
        pendingTimer.current = setTimeout(() => {
          pendingTimer.current = null;
          if (panelRef.current) panelRef.current.style.transition = "";
        }, 300);
      }
    },
    [threshold, onDismiss],
  );

  return {
    panelRef,
    touchHandlers: { onTouchStart, onTouchMove, onTouchEnd },
  };
}
