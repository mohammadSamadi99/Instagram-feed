import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "ghost" | "text";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-ink hover:opacity-90 active:scale-95 disabled:bg-muted/40 disabled:text-ink-faint disabled:cursor-not-allowed",
  ghost:
    "text-ink-soft hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed",
  text: "text-primary hover:opacity-80 disabled:text-ink-faint disabled:cursor-not-allowed",
};

const sizeClasses: Record<Size, string> = {
  sm: "px-4 py-2 text-sm",
  md: "px-5 py-2 text-sm",
  lg: "px-5 py-3 text-sm",
};

/**
 * Base button primitive. Covers primary CTAs, ghost utility actions, and
 * text/accent actions (e.g. "Post"). forwardRef-ready for Radix composition.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      fullWidth = false,
      className = "",
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        className={[
          "rounded-full font-semibold transition",
          variantClasses[variant],
          sizeClasses[size],
          fullWidth ? "w-full" : "",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
