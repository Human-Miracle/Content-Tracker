import type { ReactNode } from "react";

/** The one card shape in the app. Everything else is a variation on it. */
export const cardBase = "rounded-[20px] border border-border bg-surface";

export function Card({
  interactive = false,
  className = "",
  children,
}: {
  /** Adds the pointer-only hover lift. Use for cards that open something. */
  interactive?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return <div className={`${cardBase} ${interactive ? "lift" : ""} ${className}`}>{children}</div>;
}

/**
 * The tinted block that fills the top of a folder card — the colour that makes the
 * library scannable. Expects an `accent-*` class on itself or an ancestor.
 */
export function TintPanel({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-[16px] border border-[var(--c-edge)] bg-[var(--c-tint)] ${className}`}>{children}</div>
  );
}

/** Dashed placeholder that invites the next thing — "New folder", "New note". */
export function DashedTile({
  label,
  icon,
  onClick,
  className = "",
}: {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex min-h-[112px] w-full flex-col items-center justify-center gap-2 rounded-[20px] border border-dashed border-border-strong bg-transparent px-4 text-text-3 transition-colors duration-200 hover:border-signal hover:bg-signal-soft hover:text-signal ${className}`}
    >
      {icon && (
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-2 text-text-2 transition-colors duration-200 group-hover:bg-accent group-hover:text-on-accent">
          {icon}
        </span>
      )}
      <span className="text-[13px] font-medium">{label}</span>
    </button>
  );
}
