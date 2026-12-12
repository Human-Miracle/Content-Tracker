"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { mutate } from "swr";
import type { Note } from "@/lib/api-types";
import { accentClass, accentOf } from "@/lib/accent";
import { refreshAll, saveNote, useFolders, useShareFor } from "@/lib/client";
import { PLATFORMS, type NoteType, type PlatformKey } from "@/lib/platforms";
import { IconButton } from "@/components/ui/IconButton";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { InlineInput } from "@/components/library/InlineInput";
import { createFolderFromInput } from "@/components/shell/actions";
import { IconCheck, IconChevronDown, IconChevronLeft, IconInbox, IconMore, IconPlus, IconShare, IconTrash } from "@/components/shell/icons";
import { ShareButton } from "@/components/sharing/ShareButton";
import { ShareSheet } from "@/components/sharing/ShareSheet";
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

const row =
  "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[14px] text-text transition-colors duration-150 hover:bg-surface-2 sm:min-h-10";

/**
 * Anchored popover on desktop, bottom sheet on a phone (same DOM, different geometry).
 * The trigger lives inside so outside-press logic is trivial; the wrapper is zero-size on
 * phones when the trigger is hidden, and the fixed sheet doesn't care.
 */
function Panel({
  open, onClose, trigger, children, label, align = "left", className = "",
}: {
  open: boolean; onClose: () => void; trigger: React.ReactNode; children: React.ReactNode;
  label: string; align?: "left" | "right"; className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open, onClose]);

  return (
    <div ref={ref} className="relative">
      {trigger}
      {open && (
        <>
          <div aria-hidden onPointerDown={onClose} className="ed-fade fixed inset-0 z-40 bg-text/25 sm:hidden" />
          <div
            role="dialog"
            aria-label={label}
            className={`ed-sheet fixed inset-x-0 bottom-0 z-50 max-h-[80dvh] overflow-y-auto rounded-t-[22px] border border-b-0 border-border bg-surface p-2 pb-[calc(var(--safe-b)+12px)] shadow-[var(--shadow-lg)] sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-full sm:mt-2 sm:max-h-[70dvh] sm:rounded-2xl sm:border-b sm:p-1.5 sm:pb-1.5 ${
              align === "right" ? "sm:right-0" : "sm:left-0"
            } ${className}`}
          >
            <span aria-hidden className="mx-auto mb-1 mt-0.5 block h-1 w-9 rounded-full bg-border-strong sm:hidden" />
            {children}
          </div>
        </>
      )}
    </div>
  );
}

const IconSliders = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
    <path d="M4 8h9M17 8h3M4 16h3M11 16h9" /><circle cx="15" cy="8" r="2" /><circle cx="9" cy="16" r="2" />
  </svg>
);

function FolderMark({ folder }: { folder: { id: string; color?: string | null; emoji?: string | null } | undefined }) {
  if (folder?.emoji) return <span className="w-4 text-center text-[14px] leading-none">{folder.emoji}</span>;
  if (!folder) return <IconInbox className="h-4 w-4" />;
  return <span aria-hidden className="mx-[3px] block h-2.5 w-2.5 rounded-full bg-[var(--c)]" />;
}

/** Near-silent: a brief check after a save, a persistent note only when offline. Never animates layout. */
function SaveStatusMark({ status }: { status: SaveStatus }) {
  return (
    <span role="status" aria-live="polite" className="flex h-9 w-9 shrink-0 items-center justify-end text-[12px] tabular-nums min-[460px]:w-[68px]">
      {status === "saved" && (
        <span className="ed-saved flex items-center gap-1 text-text-3">
          <IconCheck className="h-3.5 w-3.5" />
          <span className="hidden min-[460px]:inline">Saved</span>
        </span>
      )}
      {status === "error" && (
        <span className="flex items-center gap-1.5 text-warn">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-warn" />
          <span className="hidden min-[460px]:inline">Offline</span>
          <span className="sr-only min-[460px]:hidden">Offline, will retry</span>
        </span>
      )}
    </span>
  );
}

export function NoteHeader({
  note, status, detailsOpen, setDetailsOpen, onDelete,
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
  const [shareOpen, setShareOpen] = useState(false);
  const { share } = useShareFor("note", note.id);
  const backHref = note.folderId ? `/folders/${note.folderId}` : "/";
  const backLabel = folder ? folder.name : note.folderId ? "Folder" : "Library";
  const colour = accentClass(accentOf(folder));

  const togglePlatform = (k: PlatformKey) => {
    const next = note.platforms.includes(k) ? note.platforms.filter((p) => p !== k) : [...note.platforms, k];
    void applyMeta(note, { platforms: PLATFORMS.map((p) => p.key).filter((p) => next.includes(p)) });
  };
  const setType = (t: NoteType) => { if (t !== note.type) void applyMeta(note, { type: t }); };
  const move = (folderId: string | null) => { setFolderOpen(false); if (folderId !== note.folderId) void applyMeta(note, { folderId }); };

  const platformSummary = PLATFORMS.filter((p) => note.platforms.includes(p.key)).map((p) => p.short).join(" ");

  return (
    <header className={`sticky top-0 z-30 bg-bg pt-[var(--safe-t)] md:pt-5 ${colour}`}>
      <div className="mx-auto flex h-14 w-full max-w-[744px] items-center gap-1 px-2 sm:px-6">
        {/* Shown at every width: on a desktop the sidebar is a shortcut, not a way back. */}
        <Link
          href={backHref}
          aria-label={`Back to ${backLabel}`}
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--c-edge)] bg-[var(--c-tint)] text-[var(--c)] transition-colors duration-150 before:absolute before:-inset-1 before:content-[''] hover:border-[var(--c)]"
        >
          <IconChevronLeft className="h-[18px] w-[18px]" />
        </Link>

        {/* The folder chip is both breadcrumb and mover; it carries the folder's colour. */}
        <Panel
          open={folderOpen}
          onClose={() => { setFolderOpen(false); setAddingFolder(false); }}
          label="Move to folder"
          className="sm:w-64"
          trigger={
            <button
              type="button"
              aria-expanded={folderOpen}
              aria-label={`Folder: ${folder ? folder.name : "Unfiled"}. Move to folder`}
              onClick={() => setFolderOpen(!folderOpen)}
              className="relative flex h-9 max-w-[52vw] min-w-0 items-center gap-1.5 rounded-full border border-[var(--c-edge)] bg-[var(--c-tint)] pl-2.5 pr-2 text-[13px] font-medium text-[var(--c)] transition-colors duration-150 before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] hover:border-[var(--c)] sm:max-w-xs"
            >
              <span className="text-[var(--c)]"><FolderMark folder={folder} /></span>
              <span className="truncate">{folder ? folder.name : "Unfiled"}</span>
              <IconChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
            </button>
          }
        >
          <p className="px-3 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">Move to</p>
          <button type="button" className={row} onClick={() => move(null)}>
            <span className="text-text-2"><IconInbox className="h-4 w-4" /></span>
            <span className="flex-1">Unfiled</span>
            {!note.folderId && <IconCheck className="h-4 w-4 text-signal" />}
          </button>
          {folders?.map((f) => (
            <button key={f.id} type="button" className={`${row} ${accentClass(accentOf(f))}`} onClick={() => move(f.id)}>
              <span className="text-[var(--c)]"><FolderMark folder={f} /></span>
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              {note.folderId === f.id && <IconCheck className="h-4 w-4 text-signal" />}
            </button>
          ))}
          <div className="mt-1 border-t border-border pt-1">
            {addingFolder ? (
              <div className="p-1">
                <InlineInput
                  ariaLabel="New folder name"
                  placeholder="🎬 Folder name"
                  className="h-11 text-[16px] sm:h-10 sm:text-sm"
                  onCancel={() => setAddingFolder(false)}
                  onCommit={async (v) => { setAddingFolder(false); const f = await createFolderFromInput(v); move(f.id); }}
                />
              </div>
            ) : (
              <button type="button" className={`${row} text-text-2`} onClick={() => setAddingFolder(true)}>
                <IconPlus className="h-4 w-4" /> New folder
              </button>
            )}
          </div>
        </Panel>

        <div className="flex-1" />

        <SaveStatusMark status={status} />

        {/* Handing the note out is a header-level act from sm up; on a phone the bar is
            already full, so it lives in the ⋯ menu instead. */}
        <ShareButton kind="note" id={note.id} title={note.title} className="max-sm:hidden" />

        {/* Type + platforms: a chip from sm up; on a phone it lives in the ⋯ menu. */}
        <Panel
          open={detailsOpen}
          onClose={() => setDetailsOpen(false)}
          align="right"
          label="Type and platforms"
          className="sm:w-[320px]"
          trigger={
            <button
              type="button"
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen(!detailsOpen)}
              aria-label="Type and platforms"
              className="relative hidden h-9 items-center gap-1.5 rounded-full px-3 text-[13px] text-text-2 transition-colors duration-150 hover:bg-surface-2 hover:text-text sm:flex"
            >
              <span className="font-medium capitalize text-text">{note.type}</span>
              {platformSummary && <span className="max-w-[9rem] truncate text-text-3">· {platformSummary}</span>}
              <IconChevronDown className="h-3.5 w-3.5 text-text-3" />
            </button>
          }
        >
          <div className="p-2 sm:p-2.5">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">Type</p>
            <SegmentedControl
              label="Type"
              value={note.type}
              onChange={setType}
              options={[{ value: "script", label: "Video script" }, { value: "post", label: "Post" }]}
            />
            <p className="mb-2 mt-5 text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">Publishing to</p>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((p) => {
                const on = note.platforms.includes(p.key);
                return (
                  <button
                    key={p.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => togglePlatform(p.key)}
                    className={`flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors duration-150 sm:h-9 ${
                      on ? "border-transparent bg-signal-soft text-signal" : "border-border text-text-2 hover:border-text-3 hover:text-text"
                    }`}
                  >
                    <span className="text-[11px] font-semibold">{p.short}</span>
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-[12px] text-text-3">
              {note.type === "script" ? "Tracks written → shot → edited → posted." : "Tracks written → posted."}
            </p>
          </div>
        </Panel>

        <Panel
          open={moreOpen}
          onClose={() => { setMoreOpen(false); setConfirming(false); }}
          align="right"
          label="Note actions"
          className="sm:w-60"
          trigger={
            <IconButton label="Note actions" aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)}>
              <IconMore className="h-5 w-5" />
            </IconButton>
          }
        >
          {confirming ? (
            <div className="p-2">
              <p className="text-[14px] font-semibold text-text">Delete this note?</p>
              <p className="mt-1 text-[12px] text-text-2">Its tracker history goes with it. This can&apos;t be undone.</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => setConfirming(false)} className="h-11 flex-1 rounded-xl border border-border text-[14px] transition-colors duration-150 hover:bg-surface-2 sm:h-10">Cancel</button>
                <button type="button" autoFocus onClick={() => { setMoreOpen(false); onDelete(); }} className="h-11 flex-1 rounded-xl bg-danger text-[14px] font-medium text-on-danger transition-opacity duration-150 hover:opacity-90 sm:h-10">Delete</button>
              </div>
            </div>
          ) : (
            <>
              <button type="button" className={row} onClick={() => { setMoreOpen(false); setShareOpen(true); }}>
                <span className="text-text-2"><IconShare className="h-4 w-4" /></span>
                <span className="flex-1">Share…</span>
                {share && <span className="text-[12px] text-signal">Shared</span>}
              </button>
              <button type="button" className={`${row} sm:hidden`} onClick={() => { setMoreOpen(false); setDetailsOpen(true); }}>
                <span className="text-text-2"><IconSliders className="h-4 w-4" /></span>
                <span className="flex-1">Type &amp; platforms</span>
                <span className="text-[12px] capitalize text-text-3">{note.type}</span>
              </button>
              <button type="button" className={`${row} text-danger`} onClick={() => setConfirming(true)}>
                <IconTrash className="h-4 w-4" /> Delete note…
              </button>
            </>
          )}
        </Panel>
      </div>

      {/* Outside the Panel: the menu closes to open it, so the sheet can't live inside. */}
      <ShareSheet kind="note" id={note.id} title={note.title} open={shareOpen} onClose={() => setShareOpen(false)} />
    </header>
  );
}
