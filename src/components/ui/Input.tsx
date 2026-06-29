import { forwardRef, type InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

/**
 * Base input primitive. forwardRef-ready for Radix composition and for
 * parent components that need to control focus (e.g. CommentDrawer).
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={[
          "w-full rounded-full bg-surface-elevated px-4 py-2 text-sm text-ink",
          "placeholder:text-ink-faint outline-none",
          "focus:ring-2 focus:ring-primary/50",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      />
    );
  },
);

Input.displayName = "Input";
