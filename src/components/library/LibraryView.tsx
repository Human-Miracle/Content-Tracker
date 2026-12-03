"use client";
import Link from "next/link";
import { useState } from "react";
import type { Folder } from "@/lib/api-types";
import { useFolders, useNotes } from "@/lib/client";
import { FolderRollup } from "@/components/tracker/FolderRollup";
import { createFolderFromInput } from "@/components/shell/actions";
import { useShell } from "@/components/shell/ShellContext";
import { IconCompose, IconFolder, IconLock, IconNote, IconPlus } from "@/components/shell/icons";
import { EmptyState } from "./EmptyState";
import { InlineInput } from "./InlineInput";
import { NoteList } from "./NoteList";
import { PageHeader, SectionHead, iconBtn, textBtn } from "./PageHeader";
import { lockApp } from "@/components/shell/actions";
import { FolderGridSkeleton, NoteListSkeleton } from "./Skeletons";
import { plural } from "./format";

export function LibraryView() {
  const { newNote } = useShell();
  const { data: folders, isLoading: foldersLoading } = useFolders();
  const { data: loose, isLoading: looseLoading } = useNotes({ unfiled: true });
  const [adding, setAdding] = useState(false);

  const totalNotes = (folders?.reduce((a, f) => a + f.noteCount, 0) ?? 0) + (loose?.length ?? 0);
  const ready = folders && loose;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-10 sm:px-6">
      <PageHeader
        title="Library"
        actions={
          <button type="button" onClick={() => void lockApp()} aria-label="Lock app" className={`${iconBtn} md:hidden`}>
            <IconLock />
          </button>
        }
        sub={ready ? `${plural(folders.length, "folder")} · ${plural(totalNotes, "note")}` : " "} />

      <section className="mt-6">
        <SectionHead
          title="Folders"
          action={
            <button type="button" onClick={() => setAdding(true)} className={textBtn}>
              <IconPlus className="h-4 w-4" /> New folder
            </button>
          }
        />
        {foldersLoading ? (
          <FolderGridSkeleton />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {folders?.map((f) => <FolderCard key={f.id} folder={f} />)}
            {adding && (
              <div className="flex min-h-[112px] flex-col justify-center gap-2 rounded-xl border border-accent/40 bg-surface p-4">
                <InlineInput
                  ariaLabel="Folder name"
                  placeholder="🎬 Folder name"
                  className="h-10 text-[15px]"
                  onCancel={() => setAdding(false)}
                  onCommit={async (v) => { setAdding(false); await createFolderFromInput(v); }}
                />
                <p className="text-xs text-text-3">Start with an emoji to give it an icon. Enter to save.</p>
              </div>
            )}
            {folders?.length === 0 && !adding && (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="flex min-h-[112px] flex-col items-start justify-center gap-1 rounded-xl border border-dashed border-border p-4 text-left transition-colors duration-150 hover:border-text-3 hover:bg-surface sm:col-span-2 xl:col-span-3"
              >
                <span className="flex items-center gap-2 text-[15px] font-medium text-text"><IconFolder className="h-4 w-4 text-text-2" /> Group your work into folders</span>
                <span className="text-sm text-text-2">One per series, client or campaign — progress rolls up automatically.</span>
              </button>
            )}
          </div>
        )}
      </section>

      <section className="mt-9">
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
          <EmptyState
            icon={<IconNote />}
            title={totalNotes ? "Everything's filed" : "A blank page, waiting"}
            body={totalNotes ? "Notes that aren't in a folder show up here." : "Start a script or a post. It saves as you type."}
            action={
              <button type="button" onClick={() => newNote(null)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-white transition-opacity duration-150 hover:opacity-90">
                <IconCompose className="h-4 w-4" /> New note
              </button>
            }
          />
        )}
      </section>
    </div>
  );
}

function FolderCard({ folder }: { folder: Folder }) {
  return (
    <Link
      href={`/folders/${folder.id}`}
      className="group flex min-h-[112px] flex-col gap-3 rounded-xl border border-border bg-surface p-4 transition-colors duration-150 hover:border-text-3/50"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-base">
          {folder.emoji ?? <IconFolder className="h-4 w-4 text-text-2" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-text">{folder.name}</span>
          <span className="block text-xs text-text-3">{plural(folder.noteCount, "note")}</span>
        </span>
      </div>
      {folder.noteCount > 0 ? <FolderRollup folder={folder} /> : <p className="text-sm text-text-3">Empty — ready for ideas</p>}
    </Link>
  );
}
