"use client";
import Link from "next/link";
import { useState } from "react";
import { mutate } from "swr";
import type { Note } from "@/lib/api-types";
import { refreshAll, saveNote, useFolders } from "@/lib/client";
import { PLATFORMS, type NoteType, type PlatformKey } from "@/lib/platforms";
import { InlineInput } from "@/components/library/InlineInput";
import { Popover, menuItem } from "@/components/library/Popover";
import { createFolderFromInput } from "@/components/shell/actions";
import { IconCheck, IconChevronDown, IconChevronLeft, IconFolder, IconInbox, IconMore, IconPlus, IconTrash } from "@/components/shell/icons";
import type { SaveStatus } from "./useAutosave";

type Patch = Partial<Pick<Note, "folderId" | "type" | "platforms">>;

/** Apply a structural change optimistically, then take steps (which the server derives) from the response. */
async function applyMeta(note: Note, patch: Patch) {
  const key = `/api/notes/${note.id}`;
  await mutate<Note>(key, (cur) => (cur ? { ...cur, ...patch } : cur), { revalidate: false });
  try {
    const n = await saveNote(note.id, patch);
    await mutate<Note>(key, (cur) => (cur ? { ...cur, folderId: n.folderId, type: n.type, platforms: n.platforms, steps: n.steps, updatedAt: n.updatedAt } : cur), { revalidate: false });
  } catch {
    await mutate(key); // roll back to server truth
  }
  void refreshAll();
}

const pill =
  "flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm text-text-2 transition-colors duration-150 hover:bg-surface-2 hover:text-text";

export function NoteHeader({
  note,
  status,
  detailsOpen,
  setDetailsOpen,
  onDelete,
}: {
  note: Note;
  status: SaveStatus;
  detailsOpen: boolean;
  setDetailsOpen: (o: boolean) => void;
  onDelete: () => void;
}) {
  const { data: folders } = useFolders();
  const folder = folders?.find((f) => f.id === note.folderId);
  const [folderOpen, setFolderOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [addingFolder, setAddingFolder] = useState(false);
  const backHref = note.folderId ? `/folders/${note.folderId}` : "/";
  const backLabel = folder ? folder.name : note.folderId ? "Folder" : "Library";

  const togglePlatform = (k: PlatformKey) => {
    const next = note.platforms.includes(k) ? note.platforms.filter((p) => p !== k) : [...note.platforms, k];
    void applyMeta(note, { platforms: PLATFORMS.map((p) => p.key).filter((p) => next.includes(p)) });
  };
  const setType = (t: NoteType) => { if (t !== note.type) void applyMeta(note, { type: t }); };
  const move = (folderId: string | null) => { setFolderOpen(false); if (folderId !== note.folderId) void applyMeta(note, { folderId }); };

  const platformSummary = note.platforms.length
    ? PLATFORMS.filter((p) => note.platforms.includes(p.key)).map((p) => p.short).join(" ")
    : null;

  return (
    <header className="sticky top-0 z-30 border-b border-transparent bg-bg/85 pt-[var(--safe-t)] backdrop-blur-md">
      <div className="mx-auto flex h-12 max-w-[760px] items-center gap-1 px-2 sm:px-4">
        <Link href={backHref} aria-label={`Back to ${backLabel}`} className="flex h-11 w-11 items-center justify-center rounded-full text-accent transition-colors duration-150 hover:bg-surface-2 md:hidden">
          <IconChevronLeft />
        </Link>

        {/* Folder picker doubles as a breadcrumb. */}
        <Popover
          open={folderOpen}
          onClose={() => { setFolderOpen(false); setAddingFolder(false); }}
          align="left"
          label="Move to folder"
          className="w-64"
          trigger={
            <button type="button" aria-expanded={folderOpen} aria-label="Move to folder" onClick={() => setFolderOpen(!folderOpen)} className={`${pill} min-w-0 max-w-[46vw] sm:max-w-xs`}>
              {folder?.emoji ? <span className="text-[15px] leading-none">{folder.emoji}</span> : folder ? <IconFolder className="h-4 w-4" /> : <IconInbox className="h-4 w-4" />}
              <span className="truncate">{folder ? folder.name : "Unfiled"}</span>
              <IconChevronDown className="h-3.5 w-3.5 text-text-3" />
            </button>
          }
        >
          <p className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-text-3">Move to</p>
          <div className="max-h-[50vh] overflow-y-auto">
            <button type="button" className={menuItem} onClick={() => move(null)}>
              <IconInbox className="h-4 w-4 text-text-2" />
              <span className="flex-1">Unfiled</span>
              {!note.folderId && <IconCheck className="h-4 w-4 text-accent" />}
            </button>
            {folders?.map((f) => (
              <button key={f.id} type="button" className={menuItem} onClick={() => move(f.id)}>
                {f.emoji ? <span className="w-4 text-center">{f.emoji}</span> : <IconFolder className="h-4 w-4 text-text-2" />}
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                {note.folderId === f.id && <IconCheck className="h-4 w-4 text-accent" />}
              </button>
            ))}
          </div>
          <div className="mt-1 border-t border-border pt-1">
            {addingFolder ? (
              <div className="p-1">
                <InlineInput
                  ariaLabel="New folder name"
                  placeholder="🎬 Folder name"
                  className="h-10 text-sm"
                  onCancel={() => setAddingFolder(false)}
                  onCommit={async (v) => { setAddingFolder(false); const f = await createFolderFromInput(v); move(f.id); }}
                />
              </div>
            ) : (
              <button type="button" className={`${menuItem} text-text-2`} onClick={() => setAddingFolder(true)}>
                <IconPlus className="h-4 w-4" /> New folder
              </button>
            )}
          </div>
        </Popover>

        <div className="flex-1" />

        <span aria-live="polite" className={`mr-1 hidden w-16 text-right text-xs transition-opacity duration-300 min-[380px]:block ${status === "error" ? "text-warn" : "text-text-3"} ${status === "saved" || status === "error" ? "opacity-100" : "opacity-0"}`}>
          {status === "error" ? "Offline" : "Saved"}
        </span>

        {/* Type + platforms */}
        <Popover
          open={detailsOpen}
          onClose={() => setDetailsOpen(false)}
          label="Note details"
          className="w-[300px]"
          trigger={
            <button type="button" aria-expanded={detailsOpen} onClick={() => setDetailsOpen(!detailsOpen)} className={pill} aria-label="Type and platforms">
              <span className="capitalize text-text">{note.type}</span>
              {platformSummary && <span className="hidden text-text-3 min-[400px]:inline">· {platformSummary}</span>}
              <IconChevronDown className="h-3.5 w-3.5 text-text-3" />
            </button>
          }
        >
          <div className="p-1.5">
            <p className="mb-1.5 text-xs font-medium text-text-3">Type</p>
            <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1">
              {(["script", "post"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={note.type === t}
                  onClick={() => setType(t)}
                  className={`h-9 rounded-md text-sm transition-colors duration-150 ${note.type === t ? "bg-surface font-medium text-text shadow-[0_1px_2px_rgba(0,0,0,0.08)]" : "text-text-2 hover:text-text"}`}
                >
                  {t === "script" ? "Video script" : "Post"}
                </button>
              ))}
            </div>
            <p className="mb-1.5 mt-4 text-xs font-medium text-text-3">Publishing to</p>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((p) => {
                const on = note.platforms.includes(p.key);
                return (
                  <button
                    key={p.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => togglePlatform(p.key)}
                    className={`flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors duration-150 ${
                      on ? "border-accent bg-accent-soft text-accent" : "border-border text-text-2 hover:border-text-3"
                    }`}
                  >
                    <span className="text-xs font-semibold">{p.short}</span>
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-text-3">
              {note.type === "script" ? "Tracks written → shot → edited → posted." : "Tracks written → posted."}
            </p>
          </div>
        </Popover>

        <Popover
          open={moreOpen}
          onClose={() => { setMoreOpen(false); setConfirming(false); }}
          label="Note actions"
          className="w-60"
          trigger={
            <button type="button" aria-label="Note actions" aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)} className="flex h-11 w-11 items-center justify-center rounded-full text-text-2 transition-colors duration-150 hover:bg-surface-2 hover:text-text">
              <IconMore />
            </button>
          }
        >
          {confirming ? (
            <div className="p-2">
              <p className="text-sm font-medium text-text">Delete this note?</p>
              <p className="mt-1 text-xs text-text-2">Its tracker history goes with it. This can&apos;t be undone.</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => setConfirming(false)} className="h-9 flex-1 rounded-lg border border-border text-sm transition-colors duration-150 hover:bg-surface-2">Cancel</button>
                <button type="button" autoFocus onClick={() => { setMoreOpen(false); onDelete(); }} className="h-9 flex-1 rounded-lg bg-danger text-sm font-medium text-white transition-opacity duration-150 hover:opacity-90">Delete</button>
              </div>
            </div>
          ) : (
            <button type="button" className={`${menuItem} text-danger`} onClick={() => setConfirming(true)}>
              <IconTrash className="h-4 w-4" /> Delete note…
            </button>
          )}
        </Popover>
      </div>
    </header>
  );
}

