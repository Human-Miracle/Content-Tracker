"use client";
/**
 * A shared folder: the series, and what is in it.
 *
 * The cards are the library's sticky notes rebuilt for a reader — same geometry and the
 * same folder colour, with the pencil replaced by a chevron, because the only thing a
 * visitor can do here is open one.
 */
import Link from "next/link";
import type { NoteSummary } from "@/lib/api-types";
import { accentClass } from "@/lib/accent";
import { DottedRule, StatusGlyph } from "@/components/ui/Status";
import { ProgressRing } from "@/components/ui/Progress";
import { EmptyState } from "@/components/library/EmptyState";
import { NoteListSkeleton } from "@/components/library/Skeletons";
import { NOTE_GRID } from "@/components/library/noteGrid";
import { plural, relTime } from "@/components/library/format";
import { IconChevronRight, IconNote } from "@/components/shell/icons";
import { FolderMark, ShareBar, ShareFoot, shareAccent, type ShareFolder } from "./chrome";

/** "3 Dec", gaining its year once the year has turned. */
function shortDate(iso: string, now = Date.now()): string {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/** The card's tracking mark — read-only here as it is in the app. */
function Progress({ note }: { note: NoteSummary }) {
  const total = note.steps.length;
  if (total === 0) return null;
  const done = note.steps.filter((s) => s.done).length;
  const label = `${done} of ${total} steps done`;

  if (total <= 5) {
    return (
      <span className="flex items-center gap-1" role="img" aria-label={label} title={label}>
        {note.steps.map((s) => (
          <StatusGlyph key={s.key} state={s.done ? "done" : "empty"} size={12} />
        ))}
      </span>
    );
  }
  return (
    <span title={label}>
      <ProgressRing done={done} total={total} size={26} className="text-text-2">
        <span className="text-[9px] font-semibold tabular-nums">{done}</span>
      </ProgressRing>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function SharedNoteCard({ note, href }: { note: NoteSummary; href: string }) {
  const title = note.title.trim();
  return (
    <li className="group relative flex">
      <article className="lift relative flex w-full flex-col overflow-hidden rounded-[20px] border border-[var(--c-edge)] bg-[var(--c-tint)]">
        <Link href={href} className="absolute inset-0 rounded-[20px]" aria-label={title || `Untitled ${note.type}`} />

        {/* Decoration over the link: every click belongs to the card itself. */}
        <div className="pointer-events-none relative flex flex-1 flex-col p-4 sm:p-[18px]">
          <div className="flex items-start gap-2">
            <time dateTime={note.createdAt} className="flex-1 pt-1.5 text-[12px] tabular-nums text-text-2">
              {shortDate(note.createdAt)}
            </time>
            <span
              aria-hidden
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[var(--c-edge)] bg-surface text-[var(--c)] transition-colors duration-150 group-hover:bg-[var(--c)] group-hover:text-on-accent"
            >
              <IconChevronRight className="h-[15px] w-[15px]" />
            </span>
          </div>

          <h3
            className={`mt-2.5 line-clamp-2 break-words text-[15px] font-semibold tracking-[-0.01em] ${
              title ? "text-text" : "text-text-2"
            }`}
          >
            {title || "Untitled"}
          </h3>

          <DottedRule className="mt-3 border-[var(--c-edge)]" />

          <p className="mt-3 line-clamp-4 min-h-[60px] break-words text-[13px] leading-[20px] text-text-2">
            {note.preview || <span className="italic text-text-3">Nothing written yet</span>}
          </p>

          <div className="mt-3 flex min-h-[26px] items-center gap-2">
            <time dateTime={note.updatedAt} className="min-w-0 flex-1 truncate text-[12px] tabular-nums text-text-3">
              {relTime(note.updatedAt)}
            </time>
            <Progress note={note} />
          </div>
        </div>
      </article>
    </li>
  );
}

export function SharedFolderIndex({
  token,
  folder,
  notes,
}: {
  token: string;
  folder: ShareFolder;
  notes: NoteSummary[];
}) {
  const accent = accentClass(shareAccent(folder));
  const steps = notes.reduce(
    (a, n) => ({ done: a.done + n.steps.filter((s) => s.done).length, total: a.total + n.steps.length }),
    { done: 0, total: 0 },
  );

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <ShareBar folder={null} accent={shareAccent(folder)} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-10 sm:px-6 sm:pt-6">
        <div className={accent}>
          {/* Bleeds to the edges on a phone, becomes a card once there is room. */}
          <div className="-mx-4 rounded-b-[28px] border-b border-[var(--c-edge)] bg-[var(--c-tint)] px-4 pb-7 pt-8 sm:-mx-6 sm:rounded-[28px] sm:border sm:px-7 sm:pt-9">
            <FolderMark emoji={folder.emoji} size={46} />
            <h1 className="mt-4 text-[28px] font-bold leading-[1.1] tracking-[-0.02em] text-text sm:text-[34px]">
              {folder.name}
            </h1>
            <p className="mt-2 text-[13px] leading-[18px] tabular-nums text-text-2">
              {plural(notes.length, "note")}
              {steps.total > 0 && ` · ${steps.done} of ${steps.total} steps done`}
            </p>
          </div>
        </div>

        <section className="mt-8">
          <h2 className="mb-3 text-[17px] font-semibold tracking-[-0.01em] text-text">Notes</h2>
          {notes.length > 0 ? (
            <div className={`@container ${accent}`}>
              <ul className={NOTE_GRID}>
                {notes.map((n) => (
                  <SharedNoteCard key={n.id} note={n} href={`/s/${token}/${n.id}`} />
                ))}
              </ul>
            </div>
          ) : (
            <div className={accent}>
              <EmptyState
                icon={<IconNote className="h-6 w-6" />}
                title="Nothing here yet"
                body="This folder has been shared, but there is nothing in it to read just now."
              />
            </div>
          )}
        </section>
      </main>

      <ShareFoot />
    </div>
  );
}

/** Matches the index's geometry while the payload is in flight. */
export function SharedFolderSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg" aria-busy="true" aria-label="Loading">
      <div className="h-[calc(56px+var(--safe-t))] border-b border-border" />
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 pb-10 sm:px-6 sm:pt-6">
        <div className="-mx-4 h-[164px] animate-pulse rounded-b-[28px] bg-surface-2 sm:-mx-6 sm:rounded-[28px]" />
        <div className="mt-8">
          <NoteListSkeleton />
        </div>
      </div>
    </div>
  );
}
