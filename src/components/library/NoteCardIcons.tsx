// Two marks the note card needs that the shell icon set doesn't carry.
// Same drawing conventions as src/components/shell/icons.tsx: 24-grid, round caps.
type P = { className?: string };

const S = ({ className = "", children }: P & { children: React.ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden
  >
    {children}
  </svg>
);

/** Last-touched mark in the card footer. */
export const IconClock = (p: P) => (
  <S {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 1.8" />
  </S>
);

/** The "open to edit" affordance in the card's top-right. */
export const IconPencilSquare = (p: P) => (
  <S {...p}>
    <path d="M5 19h3L18.5 8.5a2.1 2.1 0 0 0-3-3L5 16z" />
    <path d="M13.5 7l3.5 3.5" />
  </S>
);
