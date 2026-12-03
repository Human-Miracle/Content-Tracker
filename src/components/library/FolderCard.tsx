"use client";
import Link from "next/link";
import { useState } from "react";
import { accentClass, accentOf } from "@/lib/accent";
import type { Folder } from "@/lib/api-types";
import { updateFolder } from "@/lib/client";
import { cardBase, TintPanel } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/Progress";
import { IconChevronRight } from "@/components/shell/icons";
import { FolderGlyph } from "./FolderGlyph";
import { FolderMenu } from "./FolderMenu";
import { InlineInput } from "./InlineInput";
import { folderLabel, plural, splitEmoji } from "./format";

/** Steps done / steps total across every note in the folder. */
export function rollupTotals(folder: Folder) {
  const values = Object.values(folder.rollup ?? {});
  const total = values.reduce((a, v) => a + v.total, 0);
  const done = values.reduce((a, v) => a + v.done, 0);
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

/**
 * A folder, as a shelf card: the series' colour as a tinted block, its mark, its name,
 * how much of it is finished, and a way in. The `⋯` menu carries the colour picker.
 */
export function FolderCard({ folder }: { folder: Folder }) {
  const [renaming, setRenaming] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const accent = accentOf(folder);
  const { done, total, pct } = rollupTotals(folder);
  const empty = folder.noteCount === 0;

  return (
    <div
      className={`${accentClass(accent)} group relative flex flex-col ${cardBase} p-2.5 ${
        renaming || menuOpen ? "z-30" : "lift"
      }`}
    >
      {/* The link sits first so everything after it paints on top without a z-index —
          a z-index here would trap the ⋯ popover under the next card. */}
      {!renaming && (
        <Link
          href={`/folders/${folder.id}`}
          className="absolute inset-0 rounded-[20px]"
          aria-label={`${folder.name}, ${plural(folder.noteCount, "note")}`}
        />
      )}

      {/* Kept clean on purpose: a cropped watermark glyph read as a stray block against
          the dark tint, and the card says enough with one mark. */}
      <TintPanel className="pointer-events-none relative h-[96px] overflow-hidden">
        <span className="absolute bottom-3.5 left-3.5">
          <FolderGlyph emoji={folder.emoji} size={40} />
        </span>
        {total > 0 && (
          <span className="absolute top-3 right-3 rounded-full border border-[var(--c-edge)] bg-surface px-2 py-1 text-[11px] font-semibold tabular-nums text-[var(--c)]">
            {pct}%
          </span>
        )}
      </TintPanel>

      {/* Clicks fall through to the link; only the menu and the rename field take them. */}
      <div className="pointer-events-none relative flex flex-1 flex-col px-1.5 pt-3 pb-1">
        <div className="flex items-start gap-1">
          {renaming ? (
            <div className="pointer-events-auto min-w-0 flex-1">
              <InlineInput
                ariaLabel="Folder name"
                initial={folderLabel(folder)}
                className="h-9 text-[15px] font-semibold"
                onCancel={() => setRenaming(false)}
                onCommit={async (v) => {
                  setRenaming(false);
                  const { emoji, name } = splitEmoji(v);
                  await updateFolder(folder.id, { name, emoji });
                }}
              />
            </div>
          ) : (
            <h3 className="min-w-0 flex-1 truncate pt-1 text-[15px] font-semibold tracking-[-0.01em] text-text">
              {folder.name}
            </h3>
          )}
          <div className="pointer-events-auto relative -mt-0.5 -mr-1">
            <FolderMenu folder={folder} onRename={() => setRenaming(true)} onOpenChange={setMenuOpen} />
          </div>
        </div>

        <p className="mt-0.5 text-[12px] tabular-nums text-text-3">{plural(folder.noteCount, "note")}</p>

        <div className="mt-3">
          <ProgressBar done={done} total={total} />
        </div>

        <div className="mt-2.5 flex h-8 items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-[12px] tabular-nums text-text-3">
            {empty ? "Empty — ready for ideas" : total ? `${done} of ${total} steps done` : "Nothing to track yet"}
          </span>
          <span
            aria-hidden
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--c-edge)] bg-[var(--c-tint)] text-[var(--c)] transition-transform duration-200 ease-[var(--ease)] group-hover:translate-x-0.5"
          >
            <IconChevronRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </div>
  );
}
