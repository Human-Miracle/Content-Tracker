"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { accentClass, accentOf } from "@/lib/accent";
import { updateFolder, useFolders, useNotes } from "@/lib/client";
import { FolderRollup } from "@/components/tracker/FolderRollup";
import { useShell } from "@/components/shell/ShellContext";
import { IconCompose, IconNote } from "@/components/shell/icons";
import { ShareButton } from "@/components/sharing/ShareButton";
import { EmptyState } from "./EmptyState";
import { FolderGlyph, TrayGlyph } from "./FolderGlyph";
import { FolderMenu } from "./FolderMenu";
import { InlineInput } from "./InlineInput";
import { NoteList } from "./NoteList";
import { PageHeader, SectionHead, textBtn } from "./PageHeader";
import { Bone, NoteListSkeleton } from "./Skeletons";
import { folderLabel, plural, splitEmoji } from "./format";

/** The tinted banner both of these screens wear. Bleeds to the edges on a phone. */
function TintHeader({ accent, children }: { accent: string; children: React.ReactNode }) {
  return (
    <div className={accent}>
      <div className="-mx-4 rounded-b-[28px] border-b border-[var(--c-edge)] bg-[var(--c-tint)] px-4 pb-6 sm:-mx-6 sm:rounded-[28px] sm:border sm:px-6">
        {children}
      </div>
    </div>
  );
}

const primaryBtn =
  "inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 text-[14px] font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-hover";

export function FolderView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { newNote } = useShell();
  const { data: folders, isLoading: foldersLoading } = useFolders();
  const { data: notes, isLoading } = useNotes({ folderId: id });
  const folder = folders?.find((f) => f.id === id);
  const [renaming, setRenaming] = useState(false);

  if (!foldersLoading && folders && !folder) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 pt-20 sm:px-6">
        <EmptyState
          icon={<IconNote className="h-6 w-6" />}
          title="This folder is gone"
          body="It may have been deleted on another device."
          action={
            <Link href="/" className={primaryBtn}>
              Back to Library
            </Link>
          }
        />
      </div>
    );
  }

  const accent = accentOf(folder);

  const title = folder ? (
    renaming ? (
      <InlineInput
        ariaLabel="Folder name"
        initial={folderLabel(folder)}
        className="h-12 text-[24px] font-bold tracking-[-0.02em]"
        onCancel={() => setRenaming(false)}
        onCommit={async (v) => {
          setRenaming(false);
          const { emoji, name } = splitEmoji(v);
          await updateFolder(folder.id, { name, emoji });
        }}
      />
    ) : (
      <span className="flex min-w-0 items-center gap-3">
        <FolderGlyph emoji={folder.emoji} size={40} />
        <button
          type="button"
          onClick={() => setRenaming(true)}
          title="Rename"
          className="min-w-0 truncate rounded-lg text-left"
        >
          {folder.name}
        </button>
      </span>
    )
  ) : (
    <span className="flex items-center gap-3">
      <Bone className="h-10 w-10" />
      <Bone className="h-7 w-40" />
    </span>
  );

  const { done, total } = folder
    ? Object.values(folder.rollup ?? {}).reduce(
        (a, v) => ({ done: a.done + v.done, total: a.total + v.total }),
        { done: 0, total: 0 },
      )
    : { done: 0, total: 0 };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-14 sm:px-6 sm:pt-6">
      <TintHeader accent={accentClass(accent)}>
        <PageHeader
          back={{ href: "/", label: "Library" }}
          title={title}
          newNoteFolderId={id}
          sub={
            folder ? (
              <span className="tabular-nums">
                {plural(folder.noteCount, "note")}
                {total > 0 && ` · ${done} of ${total} steps done`}
              </span>
            ) : (
              " "
            )
          }
          actions={
            folder && (
              <>
              {/* Share earns a tap of its own next to the ⋯ — but only once there is room:
                  at 320px the second button eats the folder's name, so it folds into the menu. */}
              <ShareButton
                kind="folder"
                id={folder.id}
                title={folder.name}
                className="hover:bg-surface/70 max-[359px]:hidden"
                dotRing="ring-[var(--c-tint)]"
              />
              <FolderMenu
                folder={folder}
                onRename={() => setRenaming(true)}
                onDeleted={() => router.push("/")}
                triggerClassName="h-11 w-11 hover:bg-surface/70"
              />
              </>
            )
          }
        />
      </TintHeader>

      {folder && folder.noteCount > 0 && (
        <div className="mt-5 rounded-[20px] border border-border bg-surface p-4">
          <FolderRollup folder={folder} />
        </div>
      )}

      <section className="mt-8">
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
          <div className={accentClass(accent)}>
            <NoteList notes={notes} showFolder={false} />
          </div>
        ) : (
          <div className={accentClass(accent)}>
            <EmptyState
              icon={<FolderGlyph size={26} />}
              title="Nothing in here yet"
              body="Notes you start here stay in this folder. You can also move a note in from its own screen."
              action={
                <button type="button" onClick={() => newNote(id)} className={primaryBtn}>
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

export function UnfiledView() {
  const { newNote } = useShell();
  const { data: notes, isLoading } = useNotes({ unfiled: true });
  const accent = accentClass("slate");

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-14 sm:px-6 sm:pt-6">
      <TintHeader accent={accent}>
        <PageHeader
          back={{ href: "/", label: "Library" }}
          title={
            <span className="flex min-w-0 items-center gap-3">
              <TrayGlyph size={36} className="text-[var(--c)]" />
              <span className="truncate">Unfiled</span>
            </span>
          }
          sub={notes ? <span className="tabular-nums">{plural(notes.length, "note")}</span> : " "}
        />
      </TintHeader>

      <section className="mt-8">
        <SectionHead title="Notes" />
        {isLoading ? (
          <NoteListSkeleton />
        ) : notes && notes.length > 0 ? (
          <div className={accent}>
            <NoteList notes={notes} showFolder={false} />
          </div>
        ) : (
          <div className={accent}>
            <EmptyState
              icon={<TrayGlyph size={26} />}
              title="The tray is clear"
              body="Anything you write without picking a folder waits here until it has a home."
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
