"use client";
import type { NoteSummary } from "@/lib/api-types";
import { stepLabel, useStepToggle } from "./useStepToggle";

/**
 * Compact step controls. Production steps keep their words (Written / Shot / Edited) at
 * every width; platforms use short codes, set apart by a hairline. One tap toggles,
 * optimistically, and never opens the note. Chip size is fixed whether on or off, so a
 * toggle never moves anything.
 */
export function StepChips({ note, className = "" }: { note: NoteSummary; className?: string }) {
  const { isDone, toggle, failed } = useStepToggle(note.id);
  const prod = note.steps.filter((s) => stepLabel(s.key).group === "production");
  const pub = note.steps.filter((s) => stepLabel(s.key).group === "publish");

  const chip = (s: (typeof note.steps)[number]) => {
    const { label, short, group } = stepLabel(s.key);
    const done = isDone(s);
    const isProd = group === "production";
    return (
      <button
        key={s.key}
        type="button"
        aria-pressed={done}
        aria-label={`${isProd ? label : `Posted on ${label}`}: ${done ? "done" : "not done"}`}
        title={isProd ? label : `Posted on ${label}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggle(s);
        }}
        className={`relative inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-full border px-2.5 text-[12px] font-medium leading-none transition-colors duration-150 before:absolute before:-inset-x-0.5 before:-inset-y-2 before:content-[''] ${
          failed
            ? "border-danger text-danger"
            : done
              ? "border-transparent bg-done-soft text-done"
              : "border-border bg-transparent text-text-3 hover:border-text-3 hover:text-text-2"
        }`}
      >
        {isProd && (
          <span className="flex h-3 w-3 items-center justify-center">
            {done ? (
              <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M2.5 6.5l2.5 2.5 4.5-5.5" />
              </svg>
            ) : (
              <span className="h-2 w-2 rounded-full border-[1.5px] border-current opacity-70" />
            )}
          </span>
        )}
        <span className={isProd ? "" : "min-w-[1ch] tracking-[0.02em]"}>{short}</span>
      </button>
    );
  };

  return (
    <div
      className={`flex flex-wrap items-center gap-x-1.5 gap-y-2 ${className}`}
      onClick={(e) => e.stopPropagation()}
      role="group"
      aria-label="Steps"
    >
      {prod.map(chip)}
      {prod.length > 0 && pub.length > 0 && <span aria-hidden className="mx-0.5 h-4 w-px bg-border-strong" />}
      {pub.map(chip)}
      <span className="sr-only" role="status">{failed ? "Couldn't save that change" : ""}</span>
    </div>
  );
}
