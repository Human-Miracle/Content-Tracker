import type { ReactNode } from "react";

/**
 * Slim completion bar. Uses the surrounding accent family by default so a folder's
 * progress is drawn in the folder's own colour.
 */
export function ProgressBar({
  done,
  total,
  tone = "accent-family",
  className = "",
}: {
  done: number;
  total: number;
  tone?: "accent-family" | "done";
  className?: string;
}) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div
      className={`h-1.5 w-full overflow-hidden rounded-full bg-surface-2 ${className}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${done} of ${total} complete`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${tone === "done" ? "bg-done" : "bg-[var(--c,var(--accent))]"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Compact circular progress. Shows the count inside, or whatever `children` you pass. */
export function ProgressRing({
  done,
  total,
  size = 32,
  children,
  className = "",
}: {
  done: number;
  total: number;
  size?: number;
  children?: ReactNode;
  className?: string;
}) {
  const C = 2 * Math.PI * 8;
  const pct = total > 0 ? done / total : 0;
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 20 20" className="-rotate-90" width={size} height={size} aria-hidden>
        <circle cx="10" cy="10" r="8" fill="none" strokeWidth="2" className="stroke-border" />
        {pct > 0 && (
          <circle
            cx="10" cy="10" r="8" fill="none" strokeWidth="2" strokeLinecap="round"
            strokeDasharray={`${pct * C} ${C}`}
            className="stroke-done transition-[stroke-dasharray] duration-500"
          />
        )}
      </svg>
      <span className="absolute inline-flex items-center justify-center">{children}</span>
    </span>
  );
}
