"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { forwardRef, type ReactNode } from "react";

export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;
export const SheetClose = Dialog.Close;

type SheetSide = "right" | "bottom";

// Radix Dialog sets data-state="open"|"closed" on Overlay and Content.
// Using @keyframes (not transitions) is intentional: Radix watches for
// `animationend` before unmounting the portal, giving us a proper exit slide.
const overlayClass =
  "fixed inset-0 z-40 bg-black/50 " +
  "data-[state=open]:animate-sheet-overlay-in " +
  "data-[state=closed]:animate-sheet-overlay-out";

const panelBase = "fixed z-50 flex flex-col bg-surface shadow-2xl";

const panelSide: Record<SheetSide, string> = {
  right:
    "inset-y-0 right-0 w-full max-w-sm " +
    "data-[state=open]:animate-sheet-slide-in-right " +
    "data-[state=closed]:animate-sheet-slide-out-right",
  bottom:
    "inset-x-0 bottom-0 max-h-[70dvh] rounded-t-2xl " +
    "data-[state=open]:animate-sheet-slide-in-bottom " +
    "data-[state=closed]:animate-sheet-slide-out-bottom",
};

interface SheetContentProps {
  side?: SheetSide;
  "aria-label"?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Renders into a Radix Dialog portal. forwardRef exposes the Dialog.Content
 * DOM node so callers can attach drag-to-dismiss logic via useSwipeDown.
 */
export const SheetContent = forwardRef<HTMLDivElement, SheetContentProps>(
  ({ side = "right", "aria-label": ariaLabel, className = "", children }, ref) => (
    <Dialog.Portal>
      <Dialog.Overlay className={overlayClass} />
      <Dialog.Content
        ref={ref}
        aria-label={ariaLabel}
        className={`${panelBase} ${panelSide[side]} ${className}`}
      >
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  ),
);

SheetContent.displayName = "SheetContent";
