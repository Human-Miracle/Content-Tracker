// The shared set, plus the one glyph sharing needs that icons.tsx doesn't carry.
// Re-exported from here so the sharing components have a single icon import.
export {
  IconCheck,
  IconComment,
  IconCopy,
  IconEye,
  IconLink,
  IconShare,
} from "@/components/shell/icons";

/** "Opens in a new tab" — the arrow leaving the frame. Matches the 1.6px stroke set. */
export const IconExternal = ({ className = "h-5 w-5" }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    className={`shrink-0 ${className}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="M14 5h5v5" />
    <path d="M19 5l-7.5 7.5" />
    <path d="M18 14.5V18a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 18V7.5A1.5 1.5 0 0 1 6.5 6H10" />
  </svg>
);
