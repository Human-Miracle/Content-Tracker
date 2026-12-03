"use client";
import { useId } from "react";

/**
 * The app's mark: a sticky note with its corner peeled back, the pages beneath it fanning
 * out in pink and lilac, and two red dots where the writing would be. Its colours are fixed
 * rather than themed — a logo should be the same object on paper and on black.
 *
 * Gradient ids are per-instance, so two marks on one page can't collide.
 */
export function Mark({ className = "", title }: { className?: string; title?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={`curl-${id}`} x1="13.5" y1="2" x2="21" y2="10.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ff2f16" />
          <stop offset=".5" stopColor="#ff8400" />
          <stop offset="1" stopColor="#ffc83c" />
        </linearGradient>
        <linearGradient id={`sheet-${id}`} x1="4" y1="3" x2="18" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#ece7f6" />
        </linearGradient>
      </defs>
      {/* the pages underneath, showing at the peel */}
      <path d="M12.9 1.8A8.3 8.3 0 0 0 21.8 10.1V6.2A4.4 4.4 0 0 0 17.4 1.8Z" fill="#cbc1e6" />
      <path d="M13.0 2.1A8.0 8.0 0 0 0 21.4 10.2V6.1A4.0 4.0 0 0 0 17.4 2.1Z" fill="#f49ab4" />
      {/* the sheet, its top-right corner scooped away */}
      <path
        d="M6.2 2.4h6.6A8.0 8.0 0 0 0 20.8 10.4v7.4a3.0 3.0 0 0 1-3.0 3.0H6.2a3.0 3.0 0 0 1-3.0-3.0V5.4a3.0 3.0 0 0 1 3.0-3.0Z"
        fill={`url(#sheet-${id})`}
        stroke="#ff9412"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* the peeled corner */}
      <path d="M12.8 2.4A8.0 8.0 0 0 0 20.8 10.4V5.9a3.5 3.5 0 0 0-3.5-3.5Z" fill={`url(#curl-${id})`} />
      <circle cx="9.1" cy="15.6" r="1.45" fill="#f31c10" />
      <circle cx="14.4" cy="15.6" r="1.45" fill="#f31c10" />
    </svg>
  );
}
