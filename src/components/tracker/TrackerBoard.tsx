"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Folder, NoteSummary } from "@/lib/api-types";
import { useFolders, useTracker } from "@/lib/client";
import { accentClass, accentOf } from "@/lib/accent";
import { useShell } from "@/components/shell/ShellContext";
import { PageHeader } from "@/components/library/PageHeader";
import { folderLabel, plural, relTime } from "@/components/library/format";
import { FilterPill, FilterRow } from "@/components/ui/Chip";
import { ProgressRing } from "@/components/ui/Progress";
import { DottedRule, StatusGlyph } from "@/components/ui/Status";
import { IconButton } from "@/components/ui/IconButton";
import { IconPlus } from "@/components/shell/icons";
import { StepChips } from "./StepChips";
import { pipelineStats } from "./filters";
import { STAGES, groupByStage, isComplete, postedProgress, publishedShare, type StageKey } from "./stages";

/** "all" = every note; otherwise a folder id, or "unfiled". */
type Scope = string;

export function TrackerBoard() {
  const { data: notes, error, mutate } = useTracker();
  const { data: folders } = useFolders();
  const [scope, setScope] = useState<Scope>("all");

  const folderById = useMemo(() => new Map((folders ?? []).map((f) => [f.id, f])), [folders]);

  const scoped = useMemo(() => {
    const all = notes ?? [];
    if (scope === "all") return all;
    if (scope === "unfiled") return all.filter((n) => !n.folderId || !folderById.has(n.folderId));
    return all.filter((n) => n.folderId === scope);
  }, [notes, scope, folderById]);

  const columns = useMemo(() => groupByStage(scoped), [scoped]);
  const steps = useMemo(() => pipelineStats(scoped), [scoped]);
  const live = useMemo(() => publishedShare(scoped), [scoped]);

  const scopes = useMemo(() => {
    const all = notes ?? [];
    const out: { key: Scope; label: string; count: number }[] = [{ key: "all", label: "All", count: all.length }];
    for (const f of folders ?? []) {
      const c = all.filter((n) => n.folderId === f.id).length;
      if (c) out.push({ key: f.id, label: folderLabel(f), count: c });
    }
    const unfiled = all.filter((n) => !n.folderId || !folderById.has(n.folderId)).length;
    if (unfiled) out.push({ key: "unfiled", label: "Unfiled", count: unfiled });
    return out;
  }, [notes, folders, folderById]);

  const loading = !notes && !error;

  return (
    <div className="pb-10 md:pb-16">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <PageHeader
          title="Tracker"
          sub={
            notes ? (
              `${plural(notes.length, "note")} from first draft to posted`
            ) : (
              <span className="inline-block h-4 w-44 animate-pulse rounded bg-surface-2 align-middle" />
            )
          }
        />
      </div>

      {error && !notes ? (
        <div className="mx-auto mt-8 w-full max-w-5xl px-4 sm:px-6">
          <div className="rounded-[20px] border border-border bg-surface p-8 text-center text-[14px] text-text-2">
            Couldn&apos;t load the tracker.{" "}
            <button className="font-medium text-accent hover:underline" onClick={() => mutate()}>
              Retry
            </button>
          </div>
        </div>
      ) : loading ? (
        <BoardSkeleton />
      ) : (notes ?? []).length === 0 ? (
        <div className="mx-auto mt-8 w-full max-w-5xl px-4 sm:px-6">
          <EmptyBoard />
        </div>
      ) : (
        <>
          <div className="mx-auto mt-6 w-full max-w-5xl px-4 sm:px-6">
            <div className="flex items-center gap-6 sm:gap-8">
              <Rings
                steps={{ done: steps.done, total: steps.total }}
                live={live}
              />
            </div>
            {scopes.length > 1 && (
              <FilterRow className="mt-5">
                {scopes.map((s) => (
                  <FilterPill key={s.key} label={s.label} count={s.count} active={s.key === scope} onClick={() => setScope(s.key)} />
                ))}
              </FilterRow>
            )}
          </div>

          {/* The columns scroll inside this strip; the page itself never does. */}
          <div className="mx-auto mt-6 w-full max-w-5xl snap-x snap-mandatory overflow-x-auto overflow-y-hidden px-4 sm:snap-none sm:px-6">
            <div className="flex items-stretch gap-3">
              {STAGES.map((st) => (
                <Column
                  key={st.key}
                  stage={st.key}
                  notes={columns[st.key]}
                  folderById={folderById}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** Reference 3: a ring with a bold percentage and a tiny caps label underneath. */
function Rings({ steps, live }: { steps: { done: number; total: number }; live: { done: number; total: number } }) {
  return (
    <>
      <Ring done={steps.done} total={steps.total} label="Steps done" sub={`${steps.done}/${steps.total}`} />
      <Ring done={live.done} total={live.total} label="Published" sub={`${live.done}/${live.total}`} />
    </>
  );
}

function Ring({ done, total, label, sub }: { done: number; total: number; label: string; sub: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <ProgressRing done={done} total={total} size={52}>
        <span className="text-[14px] font-bold tabular-nums tracking-[-0.02em]">
          {pct}
          <span className="text-[9px] font-semibold text-text-3">%</span>
        </span>
      </ProgressRing>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">{label}</p>
        <p className="mt-0.5 text-[13px] font-medium tabular-nums text-text-2">{sub}</p>
      </div>
    </div>
  );
}

function Column({
  stage,
  notes,
  folderById,
}: {
  stage: StageKey;
  notes: NoteSummary[];
  folderById: Map<string, Folder>;
}) {
  const { newNote } = useShell();
  const meta = STAGES.find((s) => s.key === stage)!;
  // Columns are ~82vw on a phone so the next one peeks; on a wide screen they share the row.
  return (
    <section
      aria-label={meta.label}
      className="flex w-[82vw] max-w-[320px] shrink-0 snap-start flex-col sm:w-auto sm:min-w-[184px] sm:max-w-none sm:flex-1 sm:shrink sm:basis-[232px]"
    >
      <header className="flex items-start gap-2 px-1 pb-2.5">
        <StatusGlyph state={notes.length ? meta.glyph : "empty"} size={18} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <h2 className="flex min-w-0 items-baseline gap-1.5 text-[15px] font-semibold tracking-[-0.01em]">
            <span className="truncate">{meta.label}</span>
            <span className="shrink-0 text-[12px] font-medium tabular-nums text-text-3">{notes.length}</span>
          </h2>
          {/* Height is reserved even when a stage has nothing to add, so every column's rule lines up. */}
          <p className="min-h-[13px] truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">
            {meta.hint}
          </p>
        </div>
        {stage === "idea" && (
          <IconButton label="New note" size="sm" variant="ghost" className="-mt-1 -mr-1" onClick={() => newNote()}>
            <IconPlus className="h-4 w-4" />
          </IconButton>
        )}
      </header>
      <DottedRule />
      <div className="flex flex-1 flex-col gap-2.5 pt-2.5">
        {notes.length === 0 ? (
          <p className="rounded-[16px] border border-dashed border-border px-3 py-5 text-center text-[12px] text-text-3">
            {meta.empty}
          </p>
        ) : (
          notes.map((n) => (
            <BoardCard key={n.id} note={n} folder={n.folderId ? folderById.get(n.folderId) ?? null : null} />
          ))
        )}
      </div>
    </section>
  );
}

function BoardCard({ note, folder }: { note: NoteSummary; folder: Folder | null }) {
  const complete = isComplete(note);
  const posted = postedProgress(note);
  return (
    <article
      className={`${accentClass(accentOf(folder))} lift relative overflow-hidden rounded-[16px] border border-border bg-surface transition-colors duration-150 hover:border-border-strong`}
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-[var(--c)]" />
      <div className="pl-3.5 pr-3 py-3">
        <Link
          href={`/notes/${note.id}`}
          className="block text-[15px] font-semibold leading-[1.3] tracking-[-0.01em] after:absolute after:inset-0 after:content-['']"
        >
          <span className="line-clamp-2">{note.title.trim() || <span className="text-text-3">Untitled</span>}</span>
        </Link>

        {/* Wraps rather than truncating: in a narrow column a folder name cut to "FN-7-Day …"
            tells you nothing, while the time can safely drop to its own line. */}
        <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-text-3">
          <span className="max-w-full truncate rounded-full border border-[var(--c-edge)] bg-[var(--c-tint)] px-2 py-0.5 font-medium text-[var(--c)]">
            {folder ? folderLabel(folder) : "Unfiled"}
          </span>
          <span className="shrink-0 tabular-nums">{relTime(note.updatedAt)}</span>
        </div>

        {posted.total > 1 && posted.done > 0 && (
          <p className="mt-1 text-[11px] tabular-nums text-text-3">
            {complete ? "Posted everywhere" : `${posted.done}/${posted.total} platforms posted`}
          </p>
        )}

        <DottedRule className="mt-2.5" />
        <StepChips note={note} className="relative z-10 mt-2" />
      </div>
    </article>
  );
}

function EmptyBoard() {
  const { newNote } = useShell();
  return (
    <div className="rounded-[20px] border border-dashed border-border-strong px-6 py-14 text-center">
      <div className="mx-auto mb-5 flex max-w-full items-center justify-center gap-2 overflow-hidden" aria-hidden>
        {STAGES.map((s, i) => (
          <span key={s.key} className="flex shrink-0 items-center gap-2">
            <StatusGlyph state={i === 0 ? "progress" : "empty"} size={18} />
            {i < STAGES.length - 1 && <span className="h-px w-4 border-t border-dashed border-border-strong" />}
          </span>
        ))}
      </div>
      <p className="text-[17px] font-semibold tracking-[-0.01em]">Nothing in the pipeline yet</p>
      <p className="mx-auto mt-1 max-w-xs text-[14px] text-text-2">
        Write a script or a post and it lands in Idea, then moves along as you tick each step off.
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
      <div className="mx-auto mt-6 w-full max-w-5xl px-4 sm:px-6">
        <div className="flex gap-8">
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-[52px] w-[52px] animate-pulse rounded-full bg-surface-2" />
              <div className="space-y-2">
                <div className={`${bar} h-2.5 w-16`} />
                <div className={`${bar} h-3 w-10`} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-6 w-full max-w-5xl overflow-hidden px-4 sm:px-6">
        <div className="flex gap-3">
          {STAGES.map((s, i) => (
            <div key={s.key} className="w-[82vw] max-w-[320px] shrink-0 sm:w-auto sm:min-w-[184px] sm:max-w-none sm:flex-1 sm:shrink sm:basis-[232px]">
              <div className="flex items-center gap-2 px-1 pb-2.5">
                <div className="h-[18px] w-[18px] animate-pulse rounded-full bg-surface-2" />
                <div className={`${bar} h-3.5 w-20`} />
              </div>
              <DottedRule />
              <div className="space-y-2.5 pt-2.5">
                {[0, 1].slice(0, i === 0 ? 2 : 1).map((j) => (
                  <div key={j} className="rounded-[16px] border border-border bg-surface p-3">
                    <div className={`${bar} h-4 w-4/5`} />
                    <div className={`${bar} mt-2.5 h-3 w-1/2`} />
                    <div className={`${bar} mt-3.5 h-5 w-full`} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
