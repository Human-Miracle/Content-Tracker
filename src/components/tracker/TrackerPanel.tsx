"use client";
import { useSyncExternalStore } from "react";
import type { Note } from "@/lib/api-types";
import type { StepState } from "@/lib/api-types";
import { fmtDate, stepLabel, useStepToggle } from "./useStepToggle";

const KEY = "tracker-panel-open";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const readOpen = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };

/**
 * Collapsible tracker for the note editor.
 * Production reads as a pipeline (Written → Shot → Edited) rather than three loose boxes;
 * publishing is a wrap of platform pills. Header height is fixed so typing never shifts layout.
 */
export function TrackerPanel({ note, onPickPlatforms }: { note: Note; onPickPlatforms?: () => void }) {
  const open = useSyncExternalStore(subscribe, readOpen, () => false);
  const { isDone, toggle, failed } = useStepToggle(note.id);
  const flip = () => {
    try { localStorage.setItem(KEY, open ? "0" : "1"); } catch {}
    listeners.forEach((l) => l());
  };

  const prod = note.steps.filter((s) => stepLabel(s.key).group === "production");
  const pub = note.steps.filter((s) => stepLabel(s.key).group === "publish");
  const doneCount = note.steps.filter(isDone).length;
  const postedDone = pub.filter(isDone).length;
  const allDone = note.steps.length > 0 && doneCount === note.steps.length;

  const summary = (() => {
    if (allDone) return "All done";
    if (doneCount === 0) return "Not started";
    const parts: string[] = [];
    const furthest = [...prod].reverse().find(isDone);
    if (furthest) parts.push(stepLabel(furthest.key).label);
    if (pub.length) parts.push(`${postedDone}/${pub.length} posted`);
    return parts.join(" · ") || "In progress";
  })();

  return (
    <section
      aria-label="Tracker"
      className={`overflow-hidden rounded-2xl border bg-surface transition-colors duration-150 ${
        allDone ? "border-done/30" : "border-border"
      }`}
    >
      <button
        type="button"
        onClick={flip}
        aria-expanded={open}
        className="flex min-h-12 w-full items-center gap-2.5 px-3 text-left sm:gap-3 sm:px-4"
      >
        <Ring done={doneCount} total={note.steps.length} />
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">Tracker</span>
          <span className={`block truncate text-sm font-medium ${allDone ? "text-done" : "text-text"}`}>{summary}</span>
        </span>
        {failed && <span className="shrink-0 text-xs text-danger">Couldn&apos;t save</span>}
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-text-3">
          <svg viewBox="0 0 12 12" className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M2.5 4.5L6 8l3.5-3.5" />
          </svg>
        </span>
      </button>

      {open && (
        <div className="border-t border-border px-3 pb-4 pt-3.5 sm:px-4">
          {prod.length > 1 && (
            <Section title="Production">
              <Pipeline steps={prod} isDone={isDone} onToggle={toggle} />
            </Section>
          )}
          {prod.length === 1 && (
            <Section title="Production">
              <div className="flex flex-wrap gap-2">
                <Pill label={stepLabel(prod[0].key).label} done={isDone(prod[0])} date={prod[0].doneAt} onClick={() => toggle(prod[0])} />
              </div>
            </Section>
          )}

          <Section title="Publish" trailing={pub.length > 0 ? `${postedDone}/${pub.length}` : undefined}>
            {pub.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {pub.map((s) => {
                  const { label, short } = stepLabel(s.key);
                  return (
                    // Skip the badge when it just repeats the name (X), so the pill doesn't read "X X".
                    <Pill key={s.key} label={label} badge={short === label ? undefined : short} done={isDone(s)} date={s.doneAt} onClick={() => toggle(s)} />
                  );
                })}
              </div>
            ) : (
              <EmptyPlatforms onPickPlatforms={onPickPlatforms} />
            )}
          </Section>
        </div>
      )}
    </section>
  );
}

/** Small progress ring: quiet at a glance, exact when you look. */
function Ring({ done, total }: { done: number; total: number }) {
  const C = 2 * Math.PI * 8;
  const pct = total > 0 ? done / total : 0;
  const complete = total > 0 && done === total;
  return (
    <span className="relative flex h-8 w-8 shrink-0 items-center justify-center">
      <svg viewBox="0 0 20 20" className="h-8 w-8 -rotate-90" aria-hidden>
        <circle cx="10" cy="10" r="8" fill="none" strokeWidth="2" className="stroke-border" />
        {pct > 0 && (
          <circle
            cx="10" cy="10" r="8" fill="none" strokeWidth="2" strokeLinecap="round"
            strokeDasharray={`${pct * C} ${C}`}
            className="stroke-done transition-[stroke-dasharray] duration-300"
          />
        )}
      </svg>
      <span className={`absolute text-[10px] font-semibold tabular-nums ${complete ? "text-done" : "text-text-3"}`}>
        {complete ? <Tick className="h-3 w-3 text-done" /> : done}
      </span>
    </span>
  );
}

function Section({ title, trailing, children }: { title: string; trailing?: string; children: React.ReactNode }) {
  return (
    <div className="mt-0 first:mt-0 [&+&]:mt-5">
      <div className="mb-2.5 flex items-baseline gap-2">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">{title}</h3>
        {trailing && <span className="text-[11px] tabular-nums text-text-3">{trailing}</span>}
        <span className="h-px flex-1 bg-border" />
      </div>
      {children}
    </div>
  );
}

/** Written → Shot → Edited as a connected track. The whole column is the tap target. */
function Pipeline({
  steps, isDone, onToggle,
}: { steps: StepState[]; isDone: (s: StepState) => boolean; onToggle: (s: StepState) => void }) {
  return (
    // Capped so the rails stay a readable length on a wide screen instead of stretching across it.
    <div className="flex max-w-[26rem] items-start">
      {steps.map((s, i) => {
        const done = isDone(s);
        const prevDone = i > 0 && isDone(steps[i - 1]);
        const nextDone = i < steps.length - 1 && isDone(steps[i + 1]);
        const { label } = stepLabel(s.key);
        return (
          <button
            key={s.key}
            type="button"
            onClick={() => onToggle(s)}
            aria-pressed={done}
            aria-label={`${label}: ${done ? "done" : "not done"}`}
            className="group flex min-w-0 flex-1 flex-col items-center rounded-xl py-1.5 transition-colors duration-150 hover:bg-surface-2"
          >
            <span className="flex w-full items-center" aria-hidden>
              <Rail filled={done && prevDone} hidden={i === 0} />
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200 ${
                  done
                    ? "border-done bg-done text-white"
                    : "border-border bg-surface text-transparent group-hover:border-text-3"
                }`}
              >
                <Tick className="h-3.5 w-3.5" />
              </span>
              <Rail filled={done && nextDone} hidden={i === steps.length - 1} />
            </span>
            <span className={`mt-1.5 max-w-full truncate px-0.5 text-[13px] font-medium transition-colors duration-150 ${done ? "text-text" : "text-text-2"}`}>
              {label}
            </span>
            <span className="mt-0.5 block h-3.5 text-[11px] leading-none text-text-3">{done ? fmtDate(s.doneAt) : ""}</span>
          </button>
        );
      })}
    </div>
  );
}

function Rail({ filled, hidden }: { filled: boolean; hidden: boolean }) {
  return (
    <span
      className={`h-0.5 flex-1 rounded-full transition-colors duration-200 ${
        hidden ? "bg-transparent" : filled ? "bg-done" : "bg-border"
      }`}
    />
  );
}

/** Platform (or single-step) toggle. Sized for thumbs, shaped like a chip. */
function Pill({
  label, badge, done, date, onClick,
}: { label: string; badge?: string; done: boolean; date: string | null; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={done}
      aria-label={`${badge ? `Posted on ${label}` : label}: ${done ? "done" : "not done"}`}
      className={`flex min-h-11 items-center gap-2 rounded-full border pr-3.5 text-left transition-colors duration-150 ${
        done || badge ? "pl-3" : "pl-4"
      } ${
        done
          ? "border-done/40 bg-done-soft text-text"
          : "border-border bg-surface text-text-2 hover:border-text-3 hover:bg-surface-2"
      }`}
    >
      {/* No badge and not done (e.g. X, whose short code is its name): label alone, no empty disc. */}
      {(done || badge) && (
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold leading-none transition-colors duration-150 ${
            done ? "bg-done text-white" : "bg-surface-2 text-text-3"
          }`}
        >
          {done ? <Tick className="h-3.5 w-3.5" /> : badge}
        </span>
      )}
      <span className="text-[13px] font-medium">{label}</span>
      {done && date && <span className="text-[11px] tabular-nums text-text-3">{fmtDate(date)}</span>}
    </button>
  );
}

function EmptyPlatforms({ onPickPlatforms }: { onPickPlatforms?: () => void }) {
  if (!onPickPlatforms) {
    return <p className="text-[13px] text-text-3">No target platforms yet — pick them in the platform selector to track posting.</p>;
  }
  return (
    <button
      type="button"
      onClick={onPickPlatforms}
      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border px-3 text-[13px] font-medium text-text-2 transition-colors duration-150 hover:border-accent hover:bg-accent-soft hover:text-accent sm:w-auto sm:px-4"
    >
      <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
        <path d="M7 2.5v9M2.5 7h9" />
      </svg>
      Choose platforms to track
    </button>
  );
}

function Tick({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2.5 6.5l2.5 2.5 4.5-5.5" />
    </svg>
  );
}
