"use client";
import Link from "next/link";
import { useMemo } from "react";
import { accentClass, accentOf } from "@/lib/accent";
import type { Folder, NoteSummary } from "@/lib/api-types";
import { useFolders } from "@/lib/client";
import { Chip } from "@/components/ui/Chip";
import { cardBase } from "@/components/ui/Card";
import { StepChips } from "@/components/tracker/StepChips";
import { folderLabel, relTime } from "./format";

/**
 * A note card. Outside its folder it still wears the folder's colour — the rail on the
 * left and the chip — so a mixed list stays readable at a glance.
 */
export function NoteCard({ note, folder, showFolder = true }: { note: NoteSummary; folder?: Folder; showFolder?: boolean }) {
  const title = note.title.trim();
  const accent = accentOf(folder ?? (note.folderId ? { id: note.folderId } : null));

  return (
    <li className={`${accentClass(accent)} group relative`}>
      <article className={`${cardBase} lift relative min-h-[104px] overflow-hidden`}>
        <span className="pointer-events-none absolute inset-y-3.5 left-0 w-[3px] rounded-r-full bg-[var(--c)]" aria-hidden />
        <Link
          href={`/notes/${note.id}`}
          className="absolute inset-0 z-0 rounded-[20px]"
          aria-label={title || `Untitled ${note.type}`}
        />
        <div className="pointer-events-none relative z-10 px-4 py-3.5">
          <div className="flex items-baseline gap-3">
            <h3
              className={`min-w-0 flex-1 truncate text-[15px] font-semibold tracking-[-0.01em] ${title ? "text-text" : "text-text-3"}`}
            >
              {title || "Untitled"}
            </h3>
            <time dateTime={note.updatedAt} className="shrink-0 text-[12px] tabular-nums text-text-3">
              {relTime(note.updatedAt)}
            </time>
          </div>

          <p className="mt-1 line-clamp-2 min-h-[18px] text-[13px] leading-[18px] text-text-2">
            {note.preview || <span className="text-text-3 italic">Empty {note.type} — open it and start</span>}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2">
            {showFolder && (
              <Chip tone="tint" className="max-w-[160px]">
                <span className="truncate">{folder ? folderLabel(folder) : "Unfiled"}</span>
              </Chip>
            )}
            {note.steps.length > 0 && (
              <div className="pointer-events-auto">
                <StepChips note={note} />
              </div>
            )}
          </div>
        </div>
      </article>
    </li>
  );
}

/** A stack of note cards. `showFolder` is off inside a folder, where the colour is already set. */
export function NoteList({ notes, showFolder = true }: { notes: NoteSummary[]; showFolder?: boolean }) {
  const { data: folders } = useFolders();
  const byId = useMemo(() => new Map((folders ?? []).map((f) => [f.id, f])), [folders]);
  return (
    <ul className="flex flex-col gap-2.5">
      {notes.map((n) => (
        <NoteCard key={n.id} note={n} folder={n.folderId ? byId.get(n.folderId) : undefined} showFolder={showFolder} />
      ))}
    </ul>
  );
}
