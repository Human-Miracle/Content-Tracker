"use client";
import { useSyncExternalStore } from "react";
import type { Note, StepState } from "@/lib/api-types";
import { DottedRule, StatusGlyph, StatusRow, type StatusState } from "@/components/ui/Status";
import { fmtDate, stepLabel, useStepToggle } from "./useStepToggle";

const KEY = "tracker-panel-open";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const readOpen = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };

/**
 * The note editor's tracker: a task list, not a dashboard. Dotted hairlines between rows,
 * a circular status mark on the left, one tap to toggle — done rows go muted and struck
 * through. Production first, then Publish.
 *
 * Collapsed by default with a one-line summary; the header height is fixed and the editor
 * reserves it, so nothing moves while typing.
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
  const total = note.steps.length;
  const allDone = total > 0 && doneCount === total;
  const state: StatusState = allDone ? "done" : doneCount > 0 ? "progress" : "empty";

  const summary = (() => {
    if (allDone) return "All done";
    if (doneCount === 0) return "Not started";
    const parts: string[] = [];
    const furthest = [...prod].reverse().find(isDone);
    if (furthest) parts.push(stepLabel(furthest.key).label);
    if (pub.length) parts.push(`${postedDone}/${pub.length} posted`);
    return parts.join(" · ") || "In progress";
  })();

  const row = (s: StepState) => {
    const { label, group } = stepLabel(s.key);
    const done = isDone(s);
    return (
      <StatusRow
        key={s.key}
        state={done ? "done" : "empty"}
        onClick={() => void toggle(s)}
        label={`${group === "production" ? label : `Posted on ${label}`}: ${done ? "done" : "not done"}`}
        trailing={
          // Fixed width either way, so ticking never shifts the label.
          <span className="w-12 shrink-0 text-right text-[11px] tabular-nums text-text-3">
            {done ? fmtDate(s.doneAt) : ""}
          </span>
        }
      >
        {label}
      </StatusRow>
    );
  };

  return (
    <section aria-label="Tracker" className="overflow-hidden rounded-2xl border border-border bg-surface">
      <button
        type="button"
        onClick={flip}
        aria-expanded={open}
        className="flex min-h-12 w-full items-center gap-2.5 px-3 text-left sm:gap-3 sm:px-4"
      >
        <StatusGlyph state={state} size={22} />
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">Tracker</span>
          <span className={`block truncate text-sm font-medium ${allDone ? "text-done" : "text-text"}`}>{summary}</span>
        </span>
        <span className="shrink-0 text-[11px] font-medium tabular-nums text-text-3">
          {doneCount}/{total}
        </span>
        {failed && <span className="shrink-0 text-xs text-danger">Couldn&apos;t save</span>}
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-text-3">
          <svg viewBox="0 0 12 12" className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M2.5 4.5L6 8l3.5-3.5" />
          </svg>
        </span>
      </button>

      {open && (
        <div className="border-t border-border px-3 pb-3 pt-1 sm:px-4">
          <Tab title="Production" />
          <List steps={prod} render={row} />

          <Tab title="Publish" count={pub.length ? `${postedDone}/${pub.length}` : undefined} />
          {pub.length > 0 ? (
            <List steps={pub} render={row} />
          ) : (
            <div className="pb-2 pt-1">
              <EmptyPlatforms onPickPlatforms={onPickPlatforms} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Section label with the short underline indicator from the reference. */
function Tab({ title, count }: { title: string; count?: string }) {
  return (
    <div className="flex items-baseline gap-2 pt-3">
      <span className="relative pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-text-2">
        {title}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-text" />
      </span>
      {count && <span className="text-[11px] tabular-nums text-text-3">{count}</span>}
    </div>
  );
}

/** Rows separated by dotted hairlines. */
function List({ steps, render }: { steps: StepState[]; render: (s: StepState) => React.ReactNode }) {
  return (
    <ul className="mt-1">
      {steps.map((s, i) => (
        <li key={s.key}>
          {i > 0 && <DottedRule />}
          {render(s)}
        </li>
      ))}
    </ul>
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
