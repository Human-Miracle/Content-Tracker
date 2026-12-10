"use client";
import { useState } from "react";
import { useSWRConfig } from "swr";
import { ACCENTS, ACCENT_LABELS, accentClass, autoAccent, type AccentKey } from "@/lib/accent";
import type { Folder } from "@/lib/api-types";
import { deleteFolder, updateFolder, useShareFor } from "@/lib/client";
import { IconCheck, IconMore, IconPencil, IconShare, IconTrash } from "@/components/shell/icons";
import { ShareSheet } from "@/components/sharing/ShareSheet";
import { Popover, menuItem } from "./Popover";
import { plural } from "./format";

/**
 * The swatch row that makes the library personal. Eight families plus Auto, which hands
 * the colour back to the folder's id. Optimistic: the paint lands before the request does.
 */
export function ColorSwatches({ folder }: { folder: Folder }) {
  const { mutate } = useSWRConfig();
  const [pending, setPending] = useState<AccentKey | null | undefined>(undefined);
  const chosen = pending !== undefined ? pending : folder.color;
  const resolved: AccentKey = chosen ?? autoAccent(folder.id);

  const pick = async (color: AccentKey | null) => {
    setPending(color);
    await mutate<Folder[]>(
      "/api/folders",
      (prev) => prev?.map((f) => (f.id === folder.id ? { ...f, color } : f)),
      { revalidate: false },
    );
    try {
      await updateFolder(folder.id, { color });
    } catch {
      await mutate("/api/folders");
      setPending(undefined);
    }
  };

  const swatch = (key: AccentKey, selected: boolean, label: string, onClick: () => void, auto = false) => (
    <button
      key={auto ? "auto" : key}
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={selected}
      title={label}
      className={`${accentClass(key)} relative flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-200 ease-[var(--ease)] before:absolute before:-inset-1.5 before:content-[''] hover:scale-110 active:scale-95`}
    >
      <span
        className={`flex h-full w-full items-center justify-center rounded-full ${
          auto ? "border-2 border-dashed border-[var(--c)] bg-[var(--c-tint)]" : "bg-[var(--c)]"
        } ${selected ? "ring-2 ring-[var(--c)] ring-offset-2 ring-offset-surface" : ""}`}
      >
        {selected && (
          <IconCheck className={`h-4 w-4 ${auto ? "text-[var(--c)]" : "text-surface"}`} />
        )}
        {!selected && auto && <span className="text-[10px] font-bold text-[var(--c)]">A</span>}
      </span>
    </button>
  );

  return (
    <div className="px-1.5 pt-1 pb-2">
      <div className="flex items-baseline justify-between gap-2 px-1 pb-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">Colour</span>
        <span className="truncate text-[11px] text-text-3">
          {chosen === null || chosen === undefined ? `Auto · ${ACCENT_LABELS[resolved]}` : ACCENT_LABELS[resolved]}
        </span>
      </div>
      <div className="grid grid-cols-5 justify-items-center gap-y-2.5">
        {ACCENTS.map((k) => swatch(k, chosen === k, ACCENT_LABELS[k], () => void pick(k)))}
        {swatch(resolved, chosen === null || chosen === undefined, "Auto colour", () => void pick(null), true)}
      </div>
    </div>
  );
}

/** The `⋯` menu on a folder: colour, rename, delete-with-inline-confirm. Never `confirm()`. */
export function FolderMenu({
  folder,
  onRename,
  onDeleted,
  onOpenChange,
  triggerClassName = "",
  align = "right",
}: {
  folder: Folder;
  onRename: () => void;
  onDeleted?: () => void;
  /** The card uses this to drop its hover lift — a transform would trap this panel. */
  onOpenChange?: (open: boolean) => void;
  triggerClassName?: string;
  align?: "left" | "right";
}) {
  const [open, setOpenState] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sharing, setSharing] = useState(false);
  const { share } = useShareFor("folder", folder.id);
  const setOpen = (v: boolean) => { setOpenState(v); onOpenChange?.(v); };
  const close = () => { setOpen(false); setConfirming(false); };

  return (
    <>
    <Popover
      open={open}
      onClose={close}
      align={align}
      label={`Actions for ${folder.name}`}
      className="w-[244px]"
      trigger={
        <button
          type="button"
          aria-label={`Actions for ${folder.name}`}
          aria-expanded={open}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (open) close(); else setOpen(true); }}
          className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full text-text-2 transition-colors duration-150 before:absolute before:-inset-1 before:content-[''] hover:bg-surface-2 hover:text-text ${triggerClassName}`}
        >
          <IconMore className="h-5 w-5" />
        </button>
      }
    >
      {confirming ? (
        <div className="p-2">
          <p className="text-[14px] font-semibold text-text">Delete “{folder.name}”?</p>
          <p className="mt-1 text-[12px] leading-snug text-text-2">
            {folder.noteCount ? `Its ${plural(folder.noteCount, "note")} go too. ` : ""}This can&apos;t be undone.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="h-10 flex-1 rounded-xl border border-border text-[13px] font-medium transition-colors duration-150 hover:bg-surface-2"
            >
              Cancel
            </button>
            <button
              type="button"
              autoFocus
              onClick={async () => { close(); onDeleted?.(); await deleteFolder(folder.id); }}
              className="h-10 flex-1 rounded-xl bg-danger text-[13px] font-semibold text-on-danger transition-opacity duration-150 hover:opacity-90"
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <>
          <ColorSwatches folder={folder} />
          <div className="mx-1.5 mb-1.5 h-px bg-border" />
          <button type="button" className={menuItem} onClick={() => { close(); setSharing(true); }}>
            <IconShare className="h-4 w-4 text-text-2" />
            <span className="flex-1 text-left">Share…</span>
            {share && <span className="text-[12px] text-signal">Shared</span>}
          </button>
          <button type="button" className={menuItem} onClick={() => { close(); onRename(); }}>
            <IconPencil className="h-4 w-4 text-text-2" /> Rename
          </button>
          <button type="button" className={`${menuItem} text-danger hover:bg-danger/10`} onClick={() => setConfirming(true)}>
            <IconTrash className="h-4 w-4" /> Delete folder…
          </button>
        </>
      )}
    </Popover>
    {/* Sibling of the popover: the menu closes before the sheet opens, so it can't nest. */}
    <ShareSheet kind="folder" id={folder.id} title={folder.name} open={sharing} onClose={() => setSharing(false)} />
    </>
  );
}
