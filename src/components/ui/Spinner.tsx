export function Spinner({ className = "" }: { className?: string }) {
  return (
    <div
      className={`size-8 animate-spin rounded-full border-2 border-ink-faint border-t-ink ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}
