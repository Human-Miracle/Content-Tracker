"use client";
import { useEffect, useRef } from "react";

/** Lock page scroll + restore focus + Esc to close. Shared by every overlay in the shell. */
export function useOverlay(onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); closeRef.current(); } };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, []);
}

export function Scrim({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      aria-label="Close"
      tabIndex={-1}
      onClick={onClose}
      className="absolute inset-0 animate-[fade_180ms_ease-out] cursor-default backdrop-blur-[3px] scrim"
    />
  );
}

/** Bottom sheet on a phone, centred card from sm up. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  useOverlay(onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:px-4">
      <Scrim onClose={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="sheet-up relative w-full max-w-[420px] rounded-t-[28px] border border-border bg-surface px-5 pb-[calc(20px+var(--safe-b))] pt-3 shadow-[var(--shadow-lg)] sm:rounded-[24px] sm:pb-5 sm:pt-5"
      >
        <div aria-hidden className="mx-auto mb-4 h-1 w-9 rounded-full bg-border-strong sm:hidden" />
        {children}
      </div>
    </div>
  );
}
