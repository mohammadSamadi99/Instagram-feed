import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Icon rendered inside the circular well. */
  icon: ReactNode;
  /** Optional label rendered below the icon. */
  label?: ReactNode;
  /** Maps to aria-pressed for toggle actions (e.g. like). */
  pressed?: boolean;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ icon, label, pressed, className = "", ...props }, ref) => (
    <button
      ref={ref}
      aria-pressed={pressed}
      className={`flex flex-col items-center gap-1 ${className}`}
      {...props}
    >
      <span className="grid size-11 place-items-center rounded-full bg-black/30 backdrop-blur transition-transform active:scale-90">
        {icon}
      </span>
      {label != null && (
        <span className="text-xs font-medium">{label}</span>
      )}
    </button>
  ),
);

IconButton.displayName = "IconButton";
