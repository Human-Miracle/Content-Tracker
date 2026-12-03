"use client";
import Link from "next/link";
import type { NoteSummary } from "@/lib/api-types";
import { StepChips } from "@/components/tracker/StepChips";
import { relTime } from "./format";

export function NoteRow({ note }: { note: NoteSummary }) {
  const title = note.title.trim() || "Untitled";
  return (
    <li className="group relative">
      <Link
        href={`/notes/${note.id}`}
        className="absolute inset-0 rounded-none outline-offset-[-2px] transition-colors duration-150 group-hover:bg-surface-2/60"
        aria-label={title}
      />
      {/* Content sits above the link visually but lets clicks fall through, except for the chips. */}
      <div className="pointer-events-none relative flex min-h-[76px] flex-col gap-1.5 px-4 py-3">
        <div className="flex items-baseline gap-2">
          <span className={`min-w-0 flex-1 truncate text-[15px] font-medium ${note.title.trim() ? "text-text" : "text-text-3"}`}>{title}</span>
          <span className="shrink-0 text-xs tabular-nums text-text-3">{relTime(note.updatedAt)}</span>
        </div>
        {note.preview ? (
          <p className="line-clamp-1 text-sm text-text-2">{note.preview}</p>
        ) : (
          <p className="text-sm italic text-text-3">Empty {note.type}</p>
        )}
        {note.steps.length > 0 && (
          <div className="pointer-events-auto mt-0.5 w-fit">
            <StepChips note={note} />
          </div>
        )}
      </div>
    </li>
  );
}

export function NoteList({ notes }: { notes: NoteSummary[] }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
      {notes.map((n) => <NoteRow key={n.id} note={n} />)}
    </ul>
  );
}
