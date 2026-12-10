"use client";
import Link from "next/link";
import { useMemo } from "react";
import { accentClass, accentOf } from "@/lib/accent";
import type { Folder, NoteSummary } from "@/lib/api-types";
import { useFolders } from "@/lib/client";
import { Chip } from "@/components/ui/Chip";
import { DashedTile } from "@/components/ui/Card";
import { DottedRule, StatusGlyph } from "@/components/ui/Status";
import { ProgressRing } from "@/components/ui/Progress";
import { useShell } from "@/components/shell/ShellContext";
import { IconComment } from "@/components/shell/icons";
import { IconClock, IconPencilSquare } from "./NoteCardIcons";
import { NOTE_GRID } from "./noteGrid";
import { folderLabel, plural, relTime } from "./format";

/** "3 Dec" — or "3 Dec 2024" once the year has turned. The card's top line. */
function shortDate(iso: string, now = Date.now()): string {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
}

/**
 * The quiet tracking mark in the footer: read-only, no pointer events, so it never
 * competes with the card's own link. A short run of marks while there are few steps,
 * a ring with the count once there are many.
 */
function NoteProgress({ note }: { note: NoteSummary }) {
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

/**
 * A note as a sticky note: the whole card is filled with its folder's colour, so a wall
 * of them reads like a pinboard. Date at the top, title, a rule, the opening lines, and
 * a footer that says when it was last touched and how far along it is.
 */
export function NoteCard({ note, folder, showFolder = true }: { note: NoteSummary; folder?: Folder; showFolder?: boolean }) {
  const title = note.title.trim();
  const accent = accentOf(folder ?? (note.folderId ? { id: note.folderId } : null));

  return (
    <li className={`${accentClass(accent)} group relative flex`}>
      <article className="lift relative flex w-full flex-col overflow-hidden rounded-[20px] border border-[var(--c-edge)] bg-[var(--c-tint)]">
        <Link
          href={`/notes/${note.id}`}
          className="absolute inset-0 rounded-[20px]"
          aria-label={title || `Untitled ${note.type}`}
        />

        {/* Everything below is decoration over the link — clicks fall straight through. */}
        <div className="pointer-events-none relative flex flex-1 flex-col p-4 sm:p-[18px]">
          <div className="flex items-start gap-2">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
              <time dateTime={note.createdAt} className="text-[12px] tabular-nums text-text-2">
                {shortDate(note.createdAt)}
              </time>
              {showFolder && (
                <Chip tone="tint" className="max-w-[150px] border-[var(--c-edge)] bg-surface">
                  <span className="truncate">{folder ? folderLabel(folder) : "Unfiled"}</span>
                </Chip>
              )}
            </div>
            {/* Decorative: the pencil is the card's "open to edit" affordance, and the
                card's own link already carries the click. */}
            <span
              aria-hidden
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[var(--c-edge)] bg-surface text-[var(--c)] transition-colors duration-150 group-hover:bg-[var(--c)] group-hover:text-on-accent"
            >
              <IconPencilSquare className="h-[15px] w-[15px]" />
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
            {note.preview || <span className="text-text-3 italic">Empty {note.type} — open it and start</span>}
          </p>

          <div className="mt-3 flex min-h-[26px] items-center gap-2">
            <IconClock className="h-[14px] w-[14px] shrink-0 text-text-3" />
            <time dateTime={note.updatedAt} className="min-w-0 flex-1 truncate text-[12px] tabular-nums text-text-3">
              {relTime(note.updatedAt)}
            </time>
            {/* Feedback left through a share link is otherwise invisible until you open the note. */}
            {note.comments > 0 && (
              <span
                className="flex shrink-0 items-center gap-1 rounded-full bg-signal-soft px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-signal"
                title={plural(note.comments, "open comment")}
              >
                <IconComment className="h-3 w-3" />
                {note.comments}
                <span className="sr-only">{plural(note.comments, "open comment")}</span>
              </span>
            )}
            <NoteProgress note={note} />
          </div>
        </div>
      </article>
    </li>
  );
}

/**
 * The wall of notes. Columns come from the width of the list itself, not the window, so
 * the narrower column on a folder page reflows on its own.
 */
export function NoteList({
  notes,
  showFolder = true,
  newTile = true,
}: {
  notes: NoteSummary[];
  showFolder?: boolean;
  /** The dashed "New note" cell that closes the wall. Pass false where the screen already offers one. */
  newTile?: boolean;
}) {
  const { newNote } = useShell();
  const { data: folders } = useFolders();
  const byId = useMemo(() => new Map((folders ?? []).map((f) => [f.id, f])), [folders]);
  // Every list here is either one folder's notes or the unfiled tray, so the first note
  // says where a new one belongs.
  const targetFolder = notes[0]?.folderId ?? null;

  return (
    <div className="@container">
      <ul className={NOTE_GRID}>
        {notes.map((n) => (
          <NoteCard key={n.id} note={n} folder={n.folderId ? byId.get(n.folderId) : undefined} showFolder={showFolder} />
        ))}
        {newTile && (
          <li className="flex">
            <DashedTile
              label="New note"
              icon={<IconPencilSquare className="h-4 w-4" />}
              onClick={() => newNote(targetFolder)}
              className="h-full min-h-[180px]"
            />
          </li>
        )}
      </ul>
    </div>
  );
}
