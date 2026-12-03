"use client";
import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const focusablesIn = (el: HTMLElement) =>
  Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (n) => n.offsetParent !== null || n === document.activeElement,
  );

/**
 * Lock page scroll, trap Tab inside the overlay, restore focus on close, Esc to close.
 * Shared by every overlay in the shell. Pass the dialog element's ref to get the trap;
 * without it everything else still works.
 */
export function useOverlay(onClose: () => void, containerRef?: RefObject<HTMLElement | null>) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Let the dialog's own autoFocus win; only place focus if it landed nowhere useful.
    const raf = requestAnimationFrame(() => {
      const box = containerRef?.current;
      if (!box || box.contains(document.activeElement)) return;
      (focusablesIn(box)[0] ?? box).focus?.();
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); closeRef.current(); return; }
      if (e.key !== "Tab") return;
      const box = containerRef?.current;
      if (!box) return;
      const items = focusablesIn(box);
      if (!items.length) { e.preventDefault(); box.focus?.(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      // Wrap at the ends, and pull focus back in if it has escaped the overlay entirely.
      if (!active || !box.contains(active)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [containerRef]);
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
  const box = useRef<HTMLDivElement>(null);
  useOverlay(onClose, box);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:px-4">
      <Scrim onClose={onClose} />
      <div
        ref={box}
        tabIndex={-1}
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
