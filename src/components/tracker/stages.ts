import type { NoteSummary, StepState } from "@/lib/api-types";
import type { StatusState } from "@/components/ui/Status";

/**
 * The pipeline a note moves through. Pure logic — no React, no fetching.
 *
 * A note sits in the column of the FURTHEST stage it has reached. `post` notes only ever
 * have `written` plus their posting steps (see stepsFor), so they can only reach Idea,
 * Written or Published — Shot and Edited are marked `scriptsOnly` and say so, rather than
 * pretending every note passes through them.
 */
export type StageKey = "idea" | "written" | "shot" | "edited" | "published";

export const STAGES: {
  key: StageKey;
  label: string;
  /** Micro caps line under the column name — says what landing here means. */
  hint: string;
  glyph: StatusState;
  /** True when only `script` notes can ever reach this stage. */
  scriptsOnly?: boolean;
  empty: string;
}[] = [
  { key: "idea", label: "Idea", hint: "", glyph: "empty", empty: "No untouched notes." },
  { key: "written", label: "Written", hint: "", glyph: "progress", empty: "Nothing waiting to be shot." },
  { key: "shot", label: "Shot", hint: "Scripts only", glyph: "progress", scriptsOnly: true, empty: "Nothing in the can." },
  { key: "edited", label: "Edited", hint: "Scripts only", glyph: "progress", scriptsOnly: true, empty: "Nothing cut and ready." },
  { key: "published", label: "Published", hint: "", glyph: "done", empty: "Nothing posted yet." },
];

const isDone = (n: NoteSummary, key: string) => n.steps.find((s) => s.key === key)?.done ?? false;
const postedSteps = (n: NoteSummary) => n.steps.filter((s) => s.key.startsWith("posted_"));

/** The furthest stage this note has reached. */
export function stageOf(n: NoteSummary): StageKey {
  if (postedSteps(n).some((s) => s.done)) return "published";
  if (isDone(n, "edited")) return "edited";
  if (isDone(n, "shot")) return "shot";
  if (isDone(n, "written")) return "written";
  return "idea";
}

/** Posting progress, for the notes sitting in Published that still need cross-posting. */
export function postedProgress(n: NoteSummary): { done: number; total: number } {
  const p = postedSteps(n);
  return { done: p.filter((s) => s.done).length, total: p.length };
}

/** Every applicable step ticked (and there is at least one). */
export const isComplete = (n: NoteSummary) => n.steps.length > 0 && n.steps.every((s) => s.done);

/** The next step this note could tick, in pipeline order. Null when nothing is left. */
export function nextStep(n: NoteSummary): StepState | null {
  return n.steps.find((s) => !s.done) ?? null;
}

/**
 * Split notes into the five columns. Order inside a column is stable under ticking:
 * newest first, with fully-complete notes sinking to the bottom of Published.
 */
export function groupByStage(notes: NoteSummary[]): Record<StageKey, NoteSummary[]> {
  const out = { idea: [], written: [], shot: [], edited: [], published: [] } as Record<StageKey, NoteSummary[]>;
  for (const n of notes) out[stageOf(n)].push(n);
  for (const k of Object.keys(out) as StageKey[]) {
    out[k].sort((a, b) => {
      const ca = isComplete(a) ? 1 : 0;
      const cb = isComplete(b) ? 1 : 0;
      if (ca !== cb) return ca - cb;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }
  return out;
}

/** Share of notes that have reached Published. */
export function publishedShare(notes: NoteSummary[]): { done: number; total: number } {
  return { done: notes.filter((n) => stageOf(n) === "published").length, total: notes.length };
}
