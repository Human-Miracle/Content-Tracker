"use client";
import type { NoteSummary, StepState } from "@/lib/api-types";
import { StatusGlyph } from "@/components/ui/Status";
import { stepLabel, useStepToggle } from "./useStepToggle";

/**
 * The board card's step row: one small status mark per applicable step, in pipeline order.
 * Production steps keep their words; platforms use their short code, so the row doubles as
 * the card's platform list. One tap toggles — optimistically, with rollback — and the tap
 * never reaches the card underneath, so it never opens the note.
 *
 * Marks are the same size done or not, so ticking moves nothing. The visible chip is 28px
 * but its hit area is 36; the row gap matches that growth exactly, so neighbouring targets
 * sit edge to edge instead of overlapping each other.
 */
export function StepChips({ note, className = "" }: { note: NoteSummary; className?: string }) {
  const { isDone, toggle, failed } = useStepToggle(note.id);

  const mark = (s: StepState) => {
    const { label, short, group } = stepLabel(s.key);
    const done = isDone(s);
    const isProd = group === "production";
    const name = isProd ? label : `Posted on ${label}`;
    return (
      <button
        key={s.key}
        type="button"
        aria-pressed={done}
        aria-label={`${name}: ${done ? "done" : "not done"}`}
        title={name}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void toggle(s);
        }}
        className="relative inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full pr-2 pl-1 transition-colors duration-150 before:absolute before:-inset-x-0.5 before:-inset-y-1 before:content-[''] hover:bg-surface-2"
      >
        <StatusGlyph state={done ? "done" : "empty"} size={16} />
        <span
          className={`text-[11px] font-semibold leading-none ${isProd ? "" : "tracking-[0.04em]"} ${
            done ? "text-text-2" : "text-text-3"
          }`}
        >
          {isProd ? label : short}
        </span>
      </button>
    );
  };

  return (
    <div
      className={`flex flex-wrap items-center gap-x-1 gap-y-2 ${className}`}
      onClick={(e) => e.stopPropagation()}
      role="group"
      aria-label="Steps"
    >
      {note.steps.map(mark)}
      {failed && <span className="px-1 text-[11px] font-medium text-danger">Couldn&apos;t save</span>}
      <span className="sr-only" role="status">{failed ? "Couldn't save that change" : ""}</span>
    </div>
  );
}
