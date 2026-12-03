"use client";
import { useEffect, useRef } from "react";

/**
 * Lightweight anchored popover: wrap the trigger + panel; closes on outside click / Escape.
 * Panel is absolutely positioned under the trigger and clamped to the viewport width.
 */
export function Popover({
  open,
  onClose,
  trigger,
  children,
  align = "right",
  label,
  className = "",
}: {
  open: boolean;
  onClose: () => void;
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: "left" | "right";
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open, onClose]);

  return (
    <div ref={ref} className="relative">
      {trigger}
      {open && (
        <div
          role="dialog"
          aria-label={label}
          className={`absolute top-full z-40 mt-1.5 max-w-[calc(100vw-24px)] origin-top animate-[pop_150ms_ease-out] rounded-xl border border-border bg-surface p-1.5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.25)] ${
            align === "right" ? "right-0" : "left-0"
          } ${className}`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export const menuItem =
  "flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-text transition-colors duration-150 hover:bg-surface-2";
