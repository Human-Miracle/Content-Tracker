import type { ReactNode } from "react";

export type StatusState = "empty" | "progress" | "done";

/**
 * The circular status mark used everywhere tracking appears: a dotted ring when nothing
 * has happened, a ring with a core while it is underway, a filled tick when it is done.
 * Picks up the surrounding `accent-*` family when there is one, else falls back to green.
 */
export function StatusGlyph({
  state,
  size = 22,
  className = "",
}: {
  state: StatusState;
  size?: number;
  className?: string;
}) {
  const box = { width: size, height: size };
  if (state === "done") {
    return (
      <span
        style={box}
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--c,var(--done))] text-white ${className}`}
        aria-hidden
      >
        <svg viewBox="0 0 12 12" style={{ width: size * 0.5, height: size * 0.5 }} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 6.4l2.4 2.4 4.6-5.6" />
        </svg>
      </span>
    );
  }
  if (state === "progress") {
    return (
      <span
        style={box}
        className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
        aria-hidden
      >
        <svg viewBox="0 0 24 24" style={box} className="absolute inset-0">
          <circle cx="12" cy="12" r="10" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="2.6 3.4" className="stroke-[var(--c,var(--done))]" />
        </svg>
        <span style={{ width: size * 0.32, height: size * 0.32 }} className="rounded-full bg-[var(--c,var(--done))]" />
      </span>
    );
  }
  return (
    <span style={box} className={`inline-flex shrink-0 ${className}`} aria-hidden>
      <svg viewBox="0 0 24 24" style={box}>
        <circle cx="12" cy="12" r="10" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="2.6 3.4" className="stroke-border-strong" />
      </svg>
    </span>
  );
}

/** Row separator drawn as a dotted hairline, as on the task lists in the references. */
export function DottedRule({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`block h-px w-full border-t border-dashed border-border ${className}`} />;
}

/** A labelled status mark: glyph + text, muted and struck through once complete. */
export function StatusRow({
  state,
  children,
  trailing,
  onClick,
  label,
}: {
  state: StatusState;
  children: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  label: string;
}) {
  const inner = (
    <>
      <StatusGlyph state={state} size={24} />
      <span className={`min-w-0 flex-1 truncate text-left text-[14px] font-medium ${state === "done" ? "text-text-2 line-through decoration-[1.5px]" : "text-text"}`}>
        {children}
      </span>
      {trailing}
    </>
  );
  if (!onClick) return <div className="flex min-h-11 items-center gap-3">{inner}</div>;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={state === "done"}
      aria-label={label}
      className="flex min-h-11 w-full items-center gap-3 rounded-xl px-1 transition-colors duration-150 hover:bg-surface-2"
    >
      {inner}
    </button>
  );
}
