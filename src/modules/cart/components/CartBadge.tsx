"use client";

import { useAppSelector } from "@/lib/store";
import { selectCartCount } from "../cartSlice";
import { CartIcon } from "@/components/icons";

export function CartBadge({ onClick }: { onClick: () => void }) {
  const count = useAppSelector(selectCartCount);

  return (
    <button
      onClick={onClick}
      className="relative grid size-10 place-items-center rounded-full bg-surface/70 text-ink backdrop-blur"
      aria-label={`Cart, ${count} items`}
    >
      <CartIcon />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-bold text-primary-ink">
          {count}
        </span>
      )}
    </button>
  );
}
