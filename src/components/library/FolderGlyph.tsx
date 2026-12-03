/**
 * The folder mark: a solid shape in the surrounding accent family, with the folder's
 * emoji sitting on its face like a sticker. Expects an `accent-*` class on an ancestor.
 */
export function FolderGlyph({
  emoji,
  size = 44,
  className = "",
}: {
  emoji?: string | null;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className="text-[var(--c,currentColor)]">
        <path d="M2.4 6.5A2.6 2.6 0 0 1 5 3.9h3.9c.82 0 1.59.39 2.08 1.04l.86 1.16h6.16A2.6 2.6 0 0 1 20.6 8.7v9.4a2.6 2.6 0 0 1-2.6 2.6H5a2.6 2.6 0 0 1-2.6-2.6z" />
      </svg>
      {emoji && (
        <span
          className="absolute leading-none"
          style={{ fontSize: Math.round(size * 0.42), transform: `translateY(${Math.round(size * 0.09)}px)` }}
        >
          {emoji}
        </span>
      )}
    </span>
  );
}

/** Flat stroke folder for neutral spots (empty states, the unfiled tray). */
export function TrayGlyph({ size = 44, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden
    >
      <path d="M3 13.5l2.1-7A1.6 1.6 0 0 1 6.6 5.3h10.8a1.6 1.6 0 0 1 1.5 1.2l2.1 7v4.1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M3 13.5h4.6l1 2h6.8l1-2H21" />
    </svg>
  );
}
