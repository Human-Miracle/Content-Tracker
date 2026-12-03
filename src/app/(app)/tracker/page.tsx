"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { NoteSummary } from "@/lib/api-types";
import { useFolders, useTracker } from "@/lib/client";
import { StepChips } from "@/components/tracker/StepChips";
import { FILTERS, countByFilter, filterNotes, groupByFolder, type FilterKey } from "@/components/tracker/filters";

export default function TrackerPage() {
  const { data: notes, error, isLoading, mutate } = useTracker();
  const { data: folders } = useFolders();
  const [filter, setFilter] = useState<FilterKey>("all");

  const counts = useMemo(() => countByFilter(notes ?? []), [notes]);
  const groups = useMemo(() => {
    const list = filterNotes(notes ?? [], filter);
    return groupByFolder(list, (folders ?? []).map((f) => f.id));
  }, [notes, filter, folders]);
  const folderById = useMemo(() => new Map((folders ?? []).map((f) => [f.id, f])), [folders]);
  const active = FILTERS.find((f) => f.key === filter)!;
  const showHeads = groups.length > 1 || groups.some((g) => g.folderId);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-5 sm:px-6">
      <header className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Tracker</h1>
        <p className="mt-1 text-sm text-text-2">
          {notes
            ? `${counts.all} notes · ${counts.ready} ready to shoot · ${counts.cross} to cross-post · ${counts.done} done`
            : " "}
        </p>
      </header>

      <div role="tablist" aria-label="Filter" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [scrollbar-width:none]">
        {FILTERS.map((f) => {
          const on = f.key === filter;
          return (
            <button
              key={f.key}
              role="tab"
              aria-selected={on}
              onClick={() => setFilter(f.key)}
              className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors duration-150 ${
                on ? "border-accent bg-accent-soft text-accent" : "border-border bg-surface text-text-2 hover:bg-surface-2"
              }`}
            >
              {f.label}
              <span className={`text-xs tabular-nums ${on ? "" : "text-text-3"}`}>{notes ? counts[f.key] : ""}</span>
            </button>
          );
        })}
      </div>

      {error && !notes ? (
        <div className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-2">
          Couldn&apos;t load the tracker.{" "}
          <button className="text-accent hover:underline" onClick={() => mutate()}>Retry</button>
        </div>
      ) : isLoading || !notes ? (
        <Skeleton />
      ) : groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-sm text-text-2">{active.empty}</p>
          {filter !== "all" && (
            <button className="mt-3 text-sm text-accent hover:underline" onClick={() => setFilter("all")}>Show all notes</button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => {
            const f = g.folderId ? folderById.get(g.folderId) : null;
            return (
              <section key={g.folderId ?? "unfiled"}>
                {showHeads && (
                  <h2 className="mb-2 flex items-center gap-1.5 px-1 text-xs font-medium uppercase tracking-wide text-text-3">
                    {f ? <>{f.emoji && <span>{f.emoji}</span>}{f.name}</> : "Unfiled"}
                    <span className="tabular-nums normal-case">{g.notes.length}</span>
                  </h2>
                )}
                <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
                  {g.notes.map((n) => <Row key={n.id} note={n} />)}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Row({ note }: { note: NoteSummary }) {
  return (
    <li className="relative px-3.5 py-3 transition-colors duration-150 hover:bg-surface-2">
      <div className="flex items-center gap-2">
        <Link href={`/notes/${note.id}`} className="min-w-0 flex-1 truncate text-[15px] font-medium after:absolute after:inset-0 after:content-['']">
          {note.title.trim() || <span className="text-text-3">Untitled</span>}
        </Link>
        <span className="shrink-0 rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium capitalize text-text-2">{note.type}</span>
      </div>
      <div className="relative z-10 mt-2">
        <StepChips note={note} />
      </div>
    </li>
  );
}

function Skeleton() {
  return (
    <div className="space-y-2" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="h-[74px] animate-pulse rounded-xl border border-border bg-surface" />
      ))}
    </div>
  );
}
