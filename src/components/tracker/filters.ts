import type { NoteSummary } from "@/lib/api-types";

export type FilterKey = "all" | "ready" | "shot" | "posted" | "cross" | "done";

export const FILTERS: { key: FilterKey; label: string; empty: string }[] = [
  { key: "all", label: "All", empty: "Nothing here yet. Notes you write will show up on this board." },
  { key: "ready", label: "Ready to shoot", empty: "Nothing waiting to be shot. Written scripts that haven't been filmed land here." },
  { key: "shot", label: "Shot, not posted", empty: "Nothing shot and waiting to post." },
  { key: "posted", label: "Posted somewhere", empty: "Nothing posted yet." },
  { key: "cross", label: "Needs cross-posting", empty: "Nothing half-posted. Posted on some platforms but not all lands here." },
  { key: "done", label: "Done", empty: "Nothing fully complete yet." },
];

const isDone = (n: NoteSummary, key: string) => n.steps.find((s) => s.key === key)?.done ?? false;
const posted = (n: NoteSummary) => n.steps.filter((s) => s.key.startsWith("posted_"));

/** Pure predicate: does this note belong in the given filter? */
export function matchesFilter(n: NoteSummary, f: FilterKey): boolean {
  const p = posted(n);
  const anyPosted = p.some((s) => s.done);
  switch (f) {
    case "all":
      return true;
    case "ready":
      return n.steps.some((s) => s.key === "shot") && isDone(n, "written") && !isDone(n, "shot");
    case "shot":
      return isDone(n, "shot") && !anyPosted;
    case "posted":
      return anyPosted;
    case "cross":
      return anyPosted && p.some((s) => !s.done);
    case "done":
      return n.steps.length > 0 && n.steps.every((s) => s.done);
  }
}

export const filterNotes = (notes: NoteSummary[], f: FilterKey) => notes.filter((n) => matchesFilter(n, f));

export function countByFilter(notes: NoteSummary[]): Record<FilterKey, number> {
  const out = {} as Record<FilterKey, number>;
  for (const { key } of FILTERS) out[key] = filterNotes(notes, key).length;
  return out;
}

/** Group by folder in the order given by folderIds; unknown/null folder goes last as `null`. */
export function groupByFolder(notes: NoteSummary[], folderIds: string[]): { folderId: string | null; notes: NoteSummary[] }[] {
  const map = new Map<string | null, NoteSummary[]>();
  for (const n of notes) {
    const k = n.folderId && folderIds.includes(n.folderId) ? n.folderId : null;
    map.set(k, [...(map.get(k) ?? []), n]);
  }
  const groups = folderIds.filter((id) => map.has(id)).map((id) => ({ folderId: id as string | null, notes: map.get(id)! }));
  if (map.has(null)) groups.push({ folderId: null, notes: map.get(null)! });
  return groups;
}

export type StageStat = { key: "written" | "shot" | "edited" | "posted"; label: string; done: number; total: number };

/** Aggregate pipeline numbers across notes: overall completion plus one row per stage. */
export function pipelineStats(notes: NoteSummary[]): { done: number; total: number; stages: StageStat[] } {
  const stages: StageStat[] = [
    { key: "written", label: "Written", done: 0, total: 0 },
    { key: "shot", label: "Shot", done: 0, total: 0 },
    { key: "edited", label: "Edited", done: 0, total: 0 },
    { key: "posted", label: "Posted", done: 0, total: 0 },
  ];
  let done = 0;
  let total = 0;
  for (const n of notes) {
    for (const s of n.steps) {
      total++;
      if (s.done) done++;
      const key = s.key.startsWith("posted_") ? "posted" : s.key;
      const st = stages.find((x) => x.key === key);
      if (st) {
        st.total++;
        if (s.done) st.done++;
      }
    }
  }
  return { done, total, stages };
}

export const noteProgress = (n: NoteSummary) => ({ done: n.steps.filter((s) => s.done).length, total: n.steps.length });
