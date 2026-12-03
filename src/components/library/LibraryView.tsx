"use client";
import { useState } from "react";
import { accentClass } from "@/lib/accent";
import { useFolders, useNotes } from "@/lib/client";
import { createFolderFromInput } from "@/components/shell/actions";
import { useShell } from "@/components/shell/ShellContext";
import { DashedTile } from "@/components/ui/Card";
import { IconCompose, IconPlus } from "@/components/shell/icons";
import { EmptyState } from "./EmptyState";
import { FolderCard } from "./FolderCard";
import { FolderGlyph } from "./FolderGlyph";
import { InlineInput } from "./InlineInput";
import { NoteList } from "./NoteList";
import { PageHeader, SectionHead, textBtn } from "./PageHeader";
import { FolderGridSkeleton, NoteListSkeleton } from "./Skeletons";
import { plural } from "./format";

const GRID = "grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 min-[900px]:grid-cols-3";
const primaryBtn =
  "inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 text-[14px] font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-hover";

/** The shelf: every series as a coloured card, then whatever hasn't been filed yet. */
export function LibraryView() {
  const { newNote } = useShell();
  const { data: folders, isLoading: foldersLoading } = useFolders();
  const { data: loose, isLoading: looseLoading } = useNotes({ unfiled: true });
  const [adding, setAdding] = useState(false);

  const totalNotes = (folders?.reduce((a, f) => a + f.noteCount, 0) ?? 0) + (loose?.length ?? 0);
  const ready = Boolean(folders && loose);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-14 sm:px-6">
      <PageHeader
        title="Library"
        sub={ready && folders ? `${plural(folders.length, "folder")} · ${plural(totalNotes, "note")}` : " "}
      />

      <section className="mt-8">
        <SectionHead
          title="Folders"
          action={
            !adding && (
              <button type="button" onClick={() => setAdding(true)} className={textBtn}>
                <IconPlus className="h-4 w-4" /> New folder
              </button>
            )
          }
        />
        {foldersLoading ? (
          <FolderGridSkeleton />
        ) : (
          <div className={GRID}>
            {folders?.map((f) => <FolderCard key={f.id} folder={f} />)}
            {adding ? (
              <div className="rise flex min-h-[112px] flex-col justify-center gap-2 rounded-[20px] border border-accent/50 bg-surface p-3.5">
                <InlineInput
                  ariaLabel="Folder name"
                  placeholder="🎬 Folder name"
                  className="h-11 text-[15px] font-semibold"
                  onCancel={() => setAdding(false)}
                  onCommit={async (v) => { setAdding(false); await createFolderFromInput(v); }}
                />
                <p className="px-0.5 text-[12px] leading-snug text-text-3">
                  Lead with an emoji to give it an icon. Enter saves, Esc cancels.
                </p>
              </div>
            ) : (
              <DashedTile
                label="New folder"
                icon={<IconPlus className="h-4 w-4" />}
                onClick={() => setAdding(true)}
                className="min-h-[112px]"
              />
            )}
          </div>
        )}
        {!foldersLoading && folders?.length === 0 && !adding && (
          <p className="mt-3 text-[13px] text-text-2">
            One folder per series, client or campaign — progress rolls up on its own.
          </p>
        )}
      </section>

      <section className="mt-10">
        <SectionHead
          title="Notes"
          action={
            <button type="button" onClick={() => newNote(null)} className={textBtn}>
              <IconCompose className="h-4 w-4" /> New note
            </button>
          }
        />
        {looseLoading ? (
          <NoteListSkeleton rows={3} />
        ) : loose && loose.length > 0 ? (
          <NoteList notes={loose} />
        ) : (
          <div className={accentClass("slate")}>
            <EmptyState
              icon={<FolderGlyph size={26} />}
              title={totalNotes ? "Everything's filed" : "A blank page, waiting"}
              body={
                totalNotes
                  ? "Notes that don't belong to a folder yet collect here, so nothing gets lost."
                  : "Start a script or a post. It saves as you type, and the tracker follows along."
              }
              action={
                <button type="button" onClick={() => newNote(null)} className={primaryBtn}>
                  <IconCompose className="h-4 w-4" /> New note
                </button>
              }
            />
          </div>
        )}
      </section>
    </div>
  );
}
