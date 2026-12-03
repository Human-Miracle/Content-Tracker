"use client";
import type { ReactNode } from "react";

type Tone = "neutral" | "accent" | "done" | "tint";
type Size = "sm" | "md";

const tones: Record<Tone, string> = {
  neutral: "border-border bg-surface-2 text-text-2",
  accent: "border-transparent bg-accent-soft text-accent",
  done: "border-transparent bg-done-soft text-done",
  // Uses the surrounding accent-* family.
  tint: "border-[var(--c-edge)] bg-[var(--c-tint)] text-[var(--c)]",
};

const sizes: Record<Size, string> = {
  sm: "h-6 gap-1 px-2 text-[11px]",
  md: "h-8 gap-1.5 px-3 text-[13px]",
};

/** Small rounded tag. Read-only by default; pass onClick to make it a control. */
export function Chip({
  tone = "neutral",
  size = "sm",
  className = "",
  children,
  onClick,
  active,
  ...rest
}: {
  tone?: Tone;
  size?: Size;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "children" | "className">) {
  const cls = `inline-flex shrink-0 items-center justify-center rounded-full border font-medium leading-none transition-colors duration-150 ${sizes[size]} ${tones[tone]} ${className}`;
  if (!onClick) return <span className={cls}>{children}</span>;
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`${cls} hover:border-text-3`} {...rest}>
      {children}
    </button>
  );
}

/**
 * Horizontal filter row. Scrolls sideways on a phone rather than wrapping into a
 * tall block that pushes the content people came for off the screen.
 */
export function FilterRow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0 ${className}`}>
      {children}
    </div>
  );
}

/** A filter pill with its count, as used on the tracker board. */
export function FilterPill({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count?: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors duration-150 ${
        active
          ? "border-transparent bg-text text-bg"
          : "border-border bg-surface text-text-2 hover:border-text-3 hover:text-text"
      }`}
    >
      {label}
      {count !== undefined && (
        <span className={`tabular-nums ${active ? "text-bg/60" : "text-text-3"}`}>{count}</span>
      )}
    </button>
  );
}
