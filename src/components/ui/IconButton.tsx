"use client";
import type { ReactNode } from "react";

type Variant = "ghost" | "soft" | "solid" | "outline";
type Size = "sm" | "md";

const variants: Record<Variant, string> = {
  ghost: "text-text-2 hover:bg-surface-2 hover:text-text",
  soft: "bg-surface-2 text-text-2 hover:bg-surface-3 hover:text-text",
  solid: "bg-accent text-on-accent hover:bg-accent-hover",
  outline: "border border-border text-text-2 hover:border-text-3 hover:text-text",
};

// Both sizes clear the 44px touch target: sm keeps a 36px visual with an invisible
// bleed around it, so a dense row still feels right under a thumb.
const sizes: Record<Size, string> = {
  sm: "h-9 w-9 before:absolute before:-inset-1 before:content-['']",
  md: "h-11 w-11",
};

export function IconButton({
  label,
  variant = "ghost",
  size = "md",
  className = "",
  children,
  ...rest
}: {
  /** Accessible name — these buttons have no visible text. */
  label: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className" | "aria-label">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${sizes[size]} ${variants[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Text button with a leading icon — "New folder", "New note". */
export function TextButton({
  className = "",
  children,
  ...rest
}: { className?: string; children: ReactNode } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className">) {
  return (
    <button
      type="button"
      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-signal transition-colors duration-150 hover:bg-signal-soft ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
