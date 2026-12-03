"use client";
import { useSyncExternalStore } from "react";
import type { Note } from "@/lib/api-types";
import { fmtDate, stepLabel, useStepToggle } from "./useStepToggle";

const KEY = "tracker-panel-open";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const readOpen = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };

/** Collapsible tracker strip for the note editor. Fixed-height header so typing never shifts layout. */
export function TrackerPanel({ note, onPickPlatforms }: { note: Note; onPickPlatforms?: () => void }) {
  const open = useSyncExternalStore(subscribe, readOpen, () => false);
  const { isDone, toggle, failed } = useStepToggle(note.id);
  const flip = () => {
    try { localStorage.setItem(KEY, open ? "0" : "1"); } catch {}
    listeners.forEach((l) => l());
  };

  const prod = note.steps.filter((s) => stepLabel(s.key).group === "production");
  const pub = note.steps.filter((s) => stepLabel(s.key).group === "publish");
  const postedDone = pub.filter(isDone).length;
  // One line: furthest production step reached + publish count.
  const summary = (() => {
    const parts: string[] = [];
    const furthest = [...prod].reverse().find(isDone);
    parts.push(furthest ? `${stepLabel(furthest.key).label} ✓` : "Not started");
    if (pub.length) parts.push(`Posted ${postedDone}/${pub.length}`);
    return parts.join(" · ");
  })();

  const allDone = note.steps.length > 0 && note.steps.every(isDone);

  return (
    <section aria-label="Tracker" className="rounded-xl border border-border bg-surface">
      <button
        type="button"
        onClick={flip}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3.5 text-left"
      >
        <span className={`h-2 w-2 shrink-0 rounded-full ${allDone ? "bg-done" : "bg-text-3"}`} />
        <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-text-3">Tracker</span>
        <span className="min-w-0 flex-1 truncate text-sm text-text-2">{summary}</span>
        {failed && <span className="text-xs text-danger">Couldn&apos;t save</span>}
        <svg viewBox="0 0 12 12" className={`h-3 w-3 shrink-0 text-text-3 transition-transform duration-150 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2.5 4.5L6 8l3.5-3.5" />
        </svg>
      </button>

      {open && (
        <div className="space-y-4 border-t border-border px-3.5 pb-3.5 pt-3">
          {prod.length > 0 && (
            <Group title="Production">
              {prod.map((s) => (
                <Toggle key={s.key} label={stepLabel(s.key).label} done={isDone(s)} date={s.doneAt} onClick={() => toggle(s)} />
              ))}
            </Group>
          )}
          <Group title="Publish">
            {pub.map((s) => (
              <Toggle key={s.key} label={stepLabel(s.key).label} done={isDone(s)} date={s.doneAt} onClick={() => toggle(s)} />
            ))}
            {pub.length === 0 && (
              <p className="col-span-full text-sm text-text-3">
                No target platforms yet.{" "}
                {onPickPlatforms ? (
                  <button type="button" onClick={onPickPlatforms} className="text-accent underline-offset-2 hover:underline">
                    Choose platforms
                  </button>
                ) : (
                  "Pick them in the platform selector to track posting."
                )}
              </p>
            )}
          </Group>
        </div>
      )}
    </section>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-text-3">{title}</h3>
      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">{children}</div>
    </div>
  );
}

function Toggle({ label, done, date, onClick }: { label: string; done: boolean; date: string | null; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={done}
      className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 text-left transition-colors duration-150 ${
        done ? "border-done/40 bg-done-soft" : "border-border bg-surface hover:bg-surface-2"
      }`}
    >
      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${done ? "border-done bg-done text-white" : "border-text-3"}`}>
        {done && (
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M2.5 6.5l2.5 2.5 4.5-5.5" />
          </svg>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-text">{label}</span>
        <span className="block h-4 text-xs text-text-3">{done ? fmtDate(date) : ""}</span>
      </span>
    </button>
  );
}
