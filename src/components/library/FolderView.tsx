"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { deleteFolder, updateFolder, useFolders, useNotes } from "@/lib/client";
import { FolderRollup } from "@/components/tracker/FolderRollup";
import { useShell } from "@/components/shell/ShellContext";
import { IconCompose, IconMore, IconNote, IconPencil, IconTrash } from "@/components/shell/icons";
import { EmptyState } from "./EmptyState";
import { InlineInput } from "./InlineInput";
import { NoteList } from "./NoteList";
import { PageHeader, SectionHead, iconBtn, textBtn } from "./PageHeader";
import { Popover, menuItem } from "./Popover";
import { Bone, NoteListSkeleton } from "./Skeletons";
import { folderLabel, plural, splitEmoji } from "./format";

export function FolderView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { newNote } = useShell();
  const { data: folders, isLoading: foldersLoading } = useFolders();
  const { data: notes, isLoading } = useNotes({ folderId: id });
  const folder = folders?.find((f) => f.id === id);
  const [renaming, setRenaming] = useState(false);
  const [menu, setMenu] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (!foldersLoading && folders && !folder) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pt-16 sm:px-6">
        <EmptyState icon={<IconNote />} title="This folder is gone" body="It may have been deleted on another device." action={<Link href="/" className={textBtn}>Back to Library</Link>} />
      </div>
    );
  }

  const closeMenu = () => { setMenu(false); setConfirming(false); };

  const title = renaming && folder ? (
    <InlineInput
      ariaLabel="Folder name"
      initial={folderLabel(folder)}
      className="h-10 text-[22px] font-semibold"
      onCancel={() => setRenaming(false)}
      onCommit={async (v) => {
        setRenaming(false);
        const { emoji, name } = splitEmoji(v);
        await updateFolder(folder.id, { name, emoji });
      }}
    />
  ) : folder ? (
    <button type="button" onClick={() => setRenaming(true)} className="max-w-full truncate text-left" title="Rename">
      {folderLabel(folder)}
    </button>
  ) : (
    <Bone className="h-8 w-48" />
  );

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-10 sm:px-6">
      <PageHeader
        back={{ href: "/", label: "Library" }}
        title={title}
        newNoteFolderId={id}
        sub={folder ? plural(folder.noteCount, "note") : " "}
        actions={
          folder && (
            <Popover
              open={menu}
              onClose={closeMenu}
              label="Folder actions"
              className="w-64"
              trigger={
                <button type="button" aria-label="Folder actions" aria-expanded={menu} onClick={() => (menu ? closeMenu() : setMenu(true))} className={iconBtn}>
                  <IconMore />
                </button>
              }
            >
              {confirming ? (
                <div className="p-2">
                  <p className="text-sm font-medium text-text">Delete “{folder.name}”?</p>
                  <p className="mt-1 text-xs text-text-2">
                    {folder.noteCount ? `Its ${plural(folder.noteCount, "note")} will be deleted too. ` : ""}This can&apos;t be undone.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => setConfirming(false)} className="h-9 flex-1 rounded-lg border border-border text-sm transition-colors duration-150 hover:bg-surface-2">Cancel</button>
                    <button
                      type="button"
                      autoFocus
                      onClick={async () => { closeMenu(); router.push("/"); await deleteFolder(folder.id); }}
                      className="h-9 flex-1 rounded-lg bg-danger text-sm font-medium text-white transition-opacity duration-150 hover:opacity-90"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button type="button" className={menuItem} onClick={() => { closeMenu(); setRenaming(true); }}>
                    <IconPencil className="h-4 w-4 text-text-2" /> Rename
                  </button>
                  <button type="button" className={`${menuItem} text-danger`} onClick={() => setConfirming(true)}>
                    <IconTrash className="h-4 w-4" /> Delete folder…
                  </button>
                </>
              )}
            </Popover>
          )
        }
      />

      {folder && folder.noteCount > 0 && (
        <div className="mt-5 rounded-xl border border-border bg-surface p-4">
          <FolderRollup folder={folder} />
        </div>
      )}

      <section className="mt-7">
        <SectionHead
          title="Notes"
          action={
            <button type="button" onClick={() => newNote(id)} className={textBtn}>
              <IconCompose className="h-4 w-4" /> New note
            </button>
          }
        />
        {isLoading ? (
          <NoteListSkeleton />
        ) : notes && notes.length > 0 ? (
          <NoteList notes={notes} />
        ) : (
          <EmptyState
            icon={<IconNote />}
            title="Nothing in here yet"
            body="Notes you start here stay in this folder. You can also move existing notes in from the note screen."
            action={
              <button type="button" onClick={() => newNote(id)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-white transition-opacity duration-150 hover:opacity-90">
                <IconCompose className="h-4 w-4" /> New note
              </button>
            }
          />
        )}
      </section>
    </div>
  );
}

export function UnfiledView() {
  const { newNote } = useShell();
  const { data: notes, isLoading } = useNotes({ unfiled: true });
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-10 sm:px-6">
      <PageHeader back={{ href: "/", label: "Library" }} title="Unfiled" sub={notes ? plural(notes.length, "note") : " "} />
      <section className="mt-7">
        {isLoading ? (
          <NoteListSkeleton />
        ) : notes && notes.length > 0 ? (
          <NoteList notes={notes} />
        ) : (
          <EmptyState
            icon={<IconNote />}
            title="Everything's filed"
            body="Notes that aren't in a folder land here."
            action={<button type="button" onClick={() => newNote(null)} className={textBtn}><IconCompose className="h-4 w-4" /> New note</button>}
          />
        )}
      </section>
    </div>
  );
}
