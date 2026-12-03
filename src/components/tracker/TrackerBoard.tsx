"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Folder, NoteSummary } from "@/lib/api-types";
import { useFolders, useTracker } from "@/lib/client";
import { accentClass, accentOf, type AccentKey } from "@/lib/accent";
import { useShell } from "@/components/shell/ShellContext";
import { PageHeader } from "@/components/library/PageHeader";
import { plural, relTime } from "@/components/library/format";
import { Chip, FilterPill, FilterRow } from "@/components/ui/Chip";
import { ProgressBar, ProgressRing } from "@/components/ui/Progress";
import { StepChips } from "./StepChips";
import {
  FILTERS,
  countByFilter,
  filterNotes,
  groupByFolder,
  noteProgress,
  pipelineStats,
  type FilterKey,
} from "./filters";

const TILES: { key: Exclude<FilterKey, "all" | "posted">; label: string; hint: string; accent: AccentKey }[] = [
  { key: "ready", label: "Ready to shoot", hint: "Written, not filmed", accent: "violet" },
  { key: "shot", label: "Shot, unposted", hint: "In the can", accent: "blue" },
  { key: "cross", label: "Cross-post", hint: "Live on some platforms", accent: "orange" },
  { key: "done", label: "Done", hint: "Every step ticked", accent: "green" },
];

export function TrackerBoard() {
  const { data: notes, error, mutate } = useTracker();
  const { data: folders } = useFolders();
  const [filter, setFilter] = useState<FilterKey>("all");

  const counts = useMemo(() => countByFilter(notes ?? []), [notes]);
  const stats = useMemo(() => pipelineStats(notes ?? []), [notes]);
  const folderById = useMemo(() => new Map((folders ?? []).map((f) => [f.id, f])), [folders]);
  const groups = useMemo(
    () => {
      // Order by creation, not last edit: ticking a step bumps updatedAt and must not reshuffle the board.
      const stable = [...filterNotes(notes ?? [], filter)].sort((x, y) => y.createdAt.localeCompare(x.createdAt));
      return groupByFolder(stable, (folders ?? []).map((f) => f.id));
    },
    [notes, filter, folders],
  );
  const active = FILTERS.find((f) => f.key === filter)!;
  const loading = !notes && !error;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-12 sm:px-6">
      <PageHeader
        title={<span className="text-[28px] font-bold leading-[1.1] tracking-[-0.02em] sm:text-[34px]">Tracker</span>}
        sub={
          notes ? (
            counts.all === 0
              ? "Your pipeline from first draft to posted."
              : `${plural(counts.all, "note")} · ${stats.total ? Math.round((stats.done / stats.total) * 100) : 0}% of steps complete`
          ) : (
            <span className="inline-block h-4 w-48 animate-pulse rounded bg-surface-2 align-middle" />
          )
        }
      />

      <div className="mt-6 xl:grid xl:grid-cols-[minmax(0,1fr)_288px] xl:items-start xl:gap-8">
        <div className="min-w-0">
          {error && !notes ? (
            <div className="rounded-[20px] border border-border bg-surface p-8 text-center text-[14px] text-text-2">
              Couldn&apos;t load the tracker.{" "}
              <button className="font-medium text-accent hover:underline" onClick={() => mutate()}>
                Retry
              </button>
            </div>
          ) : loading ? (
            <BoardSkeleton />
          ) : counts.all === 0 ? (
            <EmptyBoard />
          ) : (
            <>
              <div className="xl:hidden">
                <Overview done={stats.done} total={stats.total} stages={stats.stages} />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 xl:grid-cols-4 xl:mt-0">
                {TILES.map((t) => (
                  <Tile
                    key={t.key}
                    label={t.label}
                    hint={t.hint}
                    accent={t.accent}
                    count={counts[t.key]}
                    total={counts.all}
                    on={filter === t.key}
                    onClick={() => setFilter(filter === t.key ? "all" : t.key)}
                  />
                ))}
              </div>

              <FilterRow className="mt-5">
                {FILTERS.map((f) => (
                  <FilterPill key={f.key} label={f.label} count={counts[f.key]} active={f.key === filter} onClick={() => setFilter(f.key)} />
                ))}
              </FilterRow>

              {groups.length === 0 ? (
                <div className="mt-5 rounded-[20px] border border-dashed border-border-strong px-6 py-12 text-center">
                  <p className="mx-auto max-w-xs text-[14px] text-text-2">{active.empty}</p>
                  <button className="mt-3 text-[13px] font-medium text-accent hover:underline" onClick={() => setFilter("all")}>
                    Show all notes
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  {groups.map((g) => (
                    <Group key={g.folderId ?? "unfiled"} folder={g.folderId ? folderById.get(g.folderId) ?? null : null} notes={g.notes} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <aside className="hidden xl:sticky xl:top-6 xl:block" aria-label="Pipeline summary">
          {notes && counts.all > 0 ? <Overview done={stats.done} total={stats.total} stages={stats.stages} /> : <div className="h-[260px] rounded-[20px] border border-border bg-surface" />}
        </aside>
      </div>
    </div>
  );
}

/** Overall completion plus the funnel: how far each stage has got. */
function Overview({ done, total, stages }: { done: number; total: number; stages: { key: string; label: string; done: number; total: number }[] }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <section className="rounded-[20px] border border-border bg-surface p-4">
      <div className="flex items-center gap-4">
        <ProgressRing done={done} total={total} size={72}>
          <span className="text-[18px] font-bold tabular-nums tracking-[-0.02em]">{pct}<span className="text-[11px] font-semibold text-text-3">%</span></span>
        </ProgressRing>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold tracking-[-0.01em]">Pipeline</p>
          <p className="mt-0.5 text-[12px] text-text-3 tabular-nums">
            {done} of {total} steps complete
          </p>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 xl:block xl:space-y-2.5">
        {stages.filter((s) => s.total > 0).map((s) => (
          <li key={s.key}>
            <div className="mb-1 flex items-baseline justify-between text-[12px]">
              <span className="font-medium text-text-2">{s.label}</span>
              <span className="tabular-nums text-text-3">
                <span className={s.done === s.total ? "font-semibold text-done" : "text-text-2"}>{s.done}</span>/{s.total}
              </span>
            </div>
            <ProgressBar done={s.done} total={s.total} tone="done" />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tile({
  label, hint, accent, count, total, on, onClick,
}: { label: string; hint: string; accent: AccentKey; count: number; total: number; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`${accentClass(accent)} lift group relative min-w-0 overflow-hidden rounded-[20px] border bg-surface p-3.5 text-left transition-colors duration-150 ${
        on ? "border-[var(--c)]" : "border-border hover:border-border-strong"
      }`}
    >
      <span className="absolute inset-x-0 top-0 h-[3px] bg-[var(--c)]" aria-hidden />
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-[30px] font-bold leading-none tracking-[-0.03em] tabular-nums">{count}</span>
        <span className="text-[11px] tabular-nums text-text-3">{total ? Math.round((count / total) * 100) : 0}%</span>
      </span>
      <span className="mt-2 block truncate text-[13px] font-semibold text-[var(--c)]">{label}</span>
      <span className="block truncate text-[12px] text-text-3">{hint}</span>
      <ProgressBar done={count} total={total} className="mt-2.5" />
    </button>
  );
}

function Group({ folder, notes }: { folder: Folder | null; notes: NoteSummary[] }) {
  const done = notes.reduce((a, n) => a + noteProgress(n).done, 0);
  const total = notes.reduce((a, n) => a + noteProgress(n).total, 0);
  return (
    <section className={`${accentClass(accentOf(folder))} overflow-hidden rounded-[20px] border border-border bg-surface`}>
      <header className="flex items-center gap-3 border-b border-[var(--c-edge)] bg-[var(--c-tint)] px-3.5 py-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface text-[14px] leading-none shadow-[var(--shadow-sm)]">
          {folder?.emoji ?? <span className="h-2.5 w-2.5 rounded-full bg-[var(--c)]" />}
        </span>
        <h2 className="min-w-0 flex-1 truncate text-[15px] font-semibold tracking-[-0.01em] text-[var(--c)]">
          {folder ? folder.name : "Unfiled"}
        </h2>
        <span className="hidden w-24 sm:block">
          <ProgressBar done={done} total={total} />
        </span>
        <span className="shrink-0 text-[12px] tabular-nums text-text-2">
          {plural(notes.length, "note")} · {total ? Math.round((done / total) * 100) : 0}%
        </span>
      </header>
      <ul className="divide-y divide-border">
        {notes.map((n) => (
          <Row key={n.id} note={n} />
        ))}
      </ul>
    </section>
  );
}

function Row({ note }: { note: NoteSummary }) {
  const { done, total } = noteProgress(note);
  const complete = total > 0 && done === total;
  return (
    <li className="relative px-3.5 py-3 transition-colors duration-150 hover:bg-surface-2">
      <div className="flex items-start gap-3">
        <ProgressRing done={done} total={total} size={28} className="mt-0.5">
          <span className={`text-[10px] font-semibold tabular-nums ${complete ? "text-done" : "text-text-3"}`}>{done}</span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <div className="min-w-0">
            <Link
              href={`/notes/${note.id}`}
              className="block truncate text-[15px] font-semibold tracking-[-0.01em] after:absolute after:inset-0 after:content-['']"
            >
              {note.title.trim() || <span className="text-text-3">Untitled</span>}
            </Link>
            <p className="mt-1 flex items-center gap-2 text-[12px] text-text-3">
              <Chip tone="tint" className="capitalize">{note.type}</Chip>
              <span className="truncate">{relTime(note.updatedAt)}</span>
            </p>
          </div>
          <StepChips note={note} className="relative z-10 mt-2.5" />
        </div>
      </div>
    </li>
  );
}

function EmptyBoard() {
  const { newNote } = useShell();
  return (
    <div className="rounded-[20px] border border-dashed border-border-strong px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex items-center justify-center gap-1.5" aria-hidden>
        {["Written", "Shot", "Edited"].map((s, i) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={`h-7 rounded-full border px-3 text-[12px] font-medium leading-7 ${i === 0 ? "border-transparent bg-done-soft text-done" : "border-border text-text-3"}`}>{s}</span>
            {i < 2 && <span className="h-px w-3 bg-border-strong" />}
          </span>
        ))}
      </div>
      <p className="text-[17px] font-semibold tracking-[-0.01em]">Nothing in the pipeline yet</p>
      <p className="mx-auto mt-1 max-w-xs text-[14px] text-text-2">
        Write a script or a post and it lands here, ready to tick off from draft to posted.
      </p>
      <button
        type="button"
        onClick={() => newNote()}
        className="mt-5 inline-flex h-11 items-center rounded-full bg-accent px-5 text-[14px] font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-hover"
      >
        Write your first note
      </button>
    </div>
  );
}

function BoardSkeleton() {
  const bar = "animate-pulse rounded-full bg-surface-2";
  return (
    <div aria-hidden>
      <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[118px] rounded-[20px] border border-border bg-surface p-3.5">
            <div className={`${bar} h-7 w-10`} />
            <div className={`${bar} mt-3 h-3 w-24`} />
            <div className={`${bar} mt-2 h-3 w-16`} />
          </div>
        ))}
      </div>
      <div className="mt-5 flex gap-2 overflow-hidden">
        {[88, 120, 130, 150].map((w, i) => (
          <div key={i} className={`${bar} h-9 shrink-0`} style={{ width: w }} />
        ))}
      </div>
      <div className="mt-5 overflow-hidden rounded-[20px] border border-border bg-surface">
        <div className="h-12 border-b border-border bg-surface-2" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3 border-b border-border px-3.5 py-3 last:border-0">
            <div className={`${bar} h-7 w-7`} />
            <div className="flex-1 space-y-2.5">
              <div className={`${bar} h-4 w-2/3`} />
              <div className={`${bar} h-6 w-4/5`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
