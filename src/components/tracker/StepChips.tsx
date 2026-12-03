"use client";
import type { NoteSummary } from "@/lib/api-types";
import { stepLabel, useStepToggle } from "./useStepToggle";

/** Tiny row of step chips. One tap toggles; never opens the note. */
export function StepChips({ note }: { note: NoteSummary }) {
  const { isDone, toggle, failed } = useStepToggle(note.id);
  return (
    <div className="flex flex-wrap items-center gap-1" onClick={(e) => e.stopPropagation()}>
      {note.steps.map((s) => {
        const { label, short, group } = stepLabel(s.key);
        const done = isDone(s);
        const prod = group === "production";
        return (
          <button
            key={s.key}
            type="button"
            aria-pressed={done}
            aria-label={`${prod ? label : `Posted on ${label}`}: ${done ? "done" : "not done"}`}
            title={prod ? label : `Posted on ${label}`}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(s); }}
            className={`relative inline-flex h-6 items-center justify-center gap-1 rounded-full border px-2 text-[11px] font-medium leading-none transition-colors duration-150 before:absolute before:-inset-2 before:content-[''] ${
              done ? "border-done bg-done text-white" : "border-border bg-transparent text-text-2 hover:border-text-3"
            }`}
          >
            {prod ? (
              <>
                {done ? <Tick /> : <span className="h-1.5 w-1.5 rounded-full border border-current opacity-60" />}
                <span>{short}</span>
              </>
            ) : (
              short
            )}
          </button>
        );
      })}
      {failed && <span className="text-[11px] text-danger" role="status">Couldn&apos;t save</span>}
    </div>
  );
}

function Tick() {
  return (
    <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2.5 6.5l2.5 2.5 4.5-5.5" />
    </svg>
  );
}
