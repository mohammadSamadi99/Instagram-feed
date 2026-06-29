"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Button, Input, Sheet, SheetContent, useToast } from "@/components";
import { useSwipeDown } from "@/lib/hooks";

import { COMMENT_POOL } from "../constants";
import { Comment } from "../types";

function pickComments(reelId: string, count: number): Comment[] {
  // Deterministic shuffle based on reel id so every reel shows different comments.
  const seed = reelId
    .split("")
    .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) & 0xffff, 7);
  const shuffled = [...COMMENT_POOL].sort(
    (a, b) =>
      ((seed * (COMMENT_POOL.indexOf(a) + 3)) % 17) -
      ((seed * (COMMENT_POOL.indexOf(b) + 5)) % 17),
  );
  return shuffled.slice(0, Math.max(3, Math.min(count, COMMENT_POOL.length)));
}

interface Props {
  open: boolean;
  onClose: () => void;
  commentCount: number;
  reelId: string;
}

export function CommentDrawer({ open, onClose, commentCount, reelId }: Props) {
  const { notify } = useToast();
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const comments = useMemo(
    () => pickComments(reelId, commentCount),
    [reelId, commentCount],
  );

  const { panelRef, touchHandlers } = useSwipeDown<HTMLDivElement>({
    onDismiss: onClose,
    threshold: 80,
  });

  // Focus the input when the drawer opens. Timer cleared if drawer closes early.
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => inputRef.current?.focus(), 300);
    return () => clearTimeout(id);
  }, [open]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setDraft("");
    notify("Comment posted (mock)");
  }

  return (
    <Sheet open={open} onOpenChange={(o: boolean) => !o && onClose()}>
      <SheetContent ref={panelRef} side="bottom" aria-label="Comments">
        {/* Drag handle — touch-none prevents the list scroll from intercepting the swipe */}
        <div
          {...touchHandlers}
          className="touch-none cursor-grab select-none flex flex-col items-center px-4 pb-2 pt-3"
        >
          <div className="mb-3 h-1.5 w-12 rounded-full bg-border/70" />
          <div className="flex w-full items-center justify-between">
            <h2 className="text-sm font-bold text-ink">
              {commentCount.toLocaleString()} comments
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Close comments"
            >
              Close
            </Button>
          </div>
        </div>

        {/* Comment list */}
        <ul className="flex-1 divide-y divide-border/40 overflow-y-auto px-4">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3 py-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-ink">
                {c.avatar}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold text-ink">
                    {c.author}
                  </span>
                  <span className="text-xs text-ink-faint">{c.ago}</span>
                </div>
                <p className="mt-0.5 text-sm text-ink-soft">{c.body}</p>
              </div>
              <div className="flex shrink-0 flex-col items-center gap-0.5 text-ink-faint">
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  aria-hidden="true"
                  fill="none"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                >
                  <path
                    d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
                    stroke="currentColor"
                  />
                </svg>
                <span className="text-xs">{c.likes}</span>
              </div>
            </li>
          ))}
        </ul>

        {/* Mock comment input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-border px-4 py-3"
        >
          <Input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add a comment… (mock)"
            className="flex-1"
          />
          <Button
            variant="text"
            size="sm"
            type="submit"
            disabled={!draft.trim()}
          >
            Post
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
