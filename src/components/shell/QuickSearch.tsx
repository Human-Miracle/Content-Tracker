"use client";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useFolders, useNotes } from "@/lib/client";
import { accentClass, accentOf } from "@/lib/accent";
import type { NoteSummary } from "@/lib/api-types";
import { relTime } from "@/components/library/format";
import { IconFolder, IconNote, IconReturn, IconSearch } from "./icons";
import { Scrim, useOverlay } from "./Sheet";

type Item = {
  key: string;
  kind: "folder" | "note";
  accent: string;
  emoji: string | null;
  label: string;
  empty: boolean;
  folderName: string | null;
  sub: string;
  href: string;
};

function Highlight({ text, needle }: { text: string; needle: string }) {
  if (!needle) return <>{text}</>;
  const i = text.toLowerCase().indexOf(needle.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <Fragment>
      {text.slice(0, i)}
      <mark className="qs-mark">{text.slice(i, i + needle.length)}</mark>
      {text.slice(i + needle.length)}
    </Fragment>
  );
}

/** Cmd/Ctrl+K palette. A top sheet on a phone, a centred palette from sm up. */
export function QuickSearch({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useOverlay(onClose, box);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [held, setHeld] = useState<NoteSummary[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setDq(q.trim()), 90);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const { data: folders } = useFolders();
  const { data: fetched, isLoading } = useNotes(dq ? { q: dq } : {});
  // Hold the previous results while the next ones load so the list never flashes empty mid-typing.
  if (fetched && fetched !== held) setHeld(fetched);
  const notes = fetched ?? held;

  const folderById = useMemo(() => new Map((folders ?? []).map((f) => [f.id, f])), [folders]);

  const { items, groups } = useMemo(() => {
    const needle = dq.toLowerCase();
    const fs: Item[] = (folders ?? [])
      .filter((f) => (needle ? f.name.toLowerCase().includes(needle) : true))
      .slice(0, needle ? 4 : 5)
      .map((f) => ({
        key: `f-${f.id}`, kind: "folder", accent: accentClass(accentOf(f)), emoji: f.emoji, label: f.name, empty: false,
        folderName: null, sub: `${f.noteCount} ${f.noteCount === 1 ? "note" : "notes"}`, href: `/folders/${f.id}`,
      }));
    const ns: Item[] = notes.slice(0, needle ? 20 : 6).map((n) => {
      const folder = n.folderId ? folderById.get(n.folderId) : undefined;
      return {
        key: `n-${n.id}`, kind: "note", accent: accentClass(accentOf(folder)), emoji: folder?.emoji ?? null,
        label: n.title.trim() || "Untitled", empty: !n.title.trim(), folderName: folder?.name ?? "Unfiled",
        sub: n.preview || relTime(n.updatedAt), href: `/notes/${n.id}`,
      };
    });
    // Notes first when searching (they are the point); recent notes then folders when idle.
    const ordered = needle ? [...ns, ...fs] : [...ns, ...fs];
    const groups = [
      { title: needle ? "Notes" : "Recent", start: 0, count: ns.length },
      { title: "Folders", start: ns.length, count: fs.length },
    ].filter((g) => g.count > 0);
    return { items: ordered, groups };
  }, [dq, folders, notes, folderById]);

  const sel = Math.min(active, Math.max(0, items.length - 1));

  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const go = (it: Item | undefined) => {
    if (!it) return;
    onClose();
    router.push(it.href);
  };

  const noResults = items.length === 0 && !isLoading && !!dq;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center sm:px-4 sm:pt-[12vh]">
      <Scrim onClose={onClose} />
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Search notes"
        className="sheet-down relative flex h-[min(88dvh,640px)] w-full flex-col overflow-hidden rounded-b-[28px] border border-border bg-surface shadow-[var(--shadow-lg)] sm:h-auto sm:max-h-[min(560px,70dvh)] sm:max-w-[600px] sm:rounded-[24px]"
      >
        <div className="flex items-center gap-2 border-b border-border pl-4 pr-2 pt-[var(--safe-t)] sm:pt-0">
          <IconSearch className="h-[18px] w-[18px] text-text-3" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setActive(Math.min(sel + 1, items.length - 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setActive(Math.max(sel - 1, 0)); }
              else if (e.key === "Enter") { e.preventDefault(); go(items[sel]); }
            }}
            placeholder="Search notes and folders"
            aria-label="Search"
            role="combobox"
            aria-expanded="true"
            aria-controls="qs-list"
            aria-activedescendant={items[sel] ? `qs-${sel}` : undefined}
            enterKeyHint="go"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-14 min-w-0 flex-1 bg-transparent text-[16px] text-text outline-none! placeholder:text-text-3"
          />
          <button type="button" onClick={onClose} className="h-11 rounded-full px-3 text-[14px] font-medium text-accent sm:hidden">Cancel</button>
          <kbd className="mr-2 hidden rounded-md border border-border px-1.5 py-1 text-[10px] font-medium leading-none text-text-3 sm:block">esc</kbd>
        </div>

        <ul ref={listRef} id="qs-list" role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {groups.map((g) => (
            <Fragment key={g.title}>
              <li role="presentation" className="px-3 pb-1 pt-3 text-[12px] font-semibold text-text-3 first:pt-1.5">{g.title}</li>
              {items.slice(g.start, g.start + g.count).map((it, j) => {
                const i = g.start + j;
                return (
                  <li
                    key={it.key}
                    id={`qs-${i}`}
                    data-idx={i}
                    role="option"
                    aria-selected={i === sel}
                    onMouseMove={() => setActive(i)}
                    onClick={() => go(it)}
                    className={`${it.accent} flex min-h-[56px] cursor-pointer items-center gap-3 rounded-[14px] px-2.5 py-2 transition-colors duration-100 ${i === sel ? "bg-surface-2" : ""}`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-[var(--c-edge)] bg-[var(--c-tint)] text-[var(--c)]">
                      {it.emoji ? <span className="text-[16px] leading-none">{it.emoji}</span> : it.kind === "folder" ? <IconFolder className="h-[18px] w-[18px]" /> : <IconNote className="h-[18px] w-[18px]" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={`truncate text-[14px] font-semibold tracking-[-0.01em] ${it.empty ? "text-text-3" : "text-text"}`}>
                          <Highlight text={it.label} needle={dq} />
                        </span>
                        {it.folderName && (
                          <span className="shrink-0 rounded-full border border-[var(--c-edge)] bg-[var(--c-tint)] px-2 py-0.5 text-[10px] font-semibold leading-none text-[var(--c)]">
                            {it.folderName}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[12px] text-text-3">
                        <Highlight text={it.sub} needle={it.kind === "note" ? dq : ""} />
                      </span>
                    </span>
                    {i === sel && <IconReturn className="hidden h-4 w-4 shrink-0 text-text-3 sm:block" />}
                  </li>
                );
              })}
            </Fragment>
          ))}
          {noResults && (
            <li role="presentation" className="flex flex-col items-center px-6 py-12 text-center">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-text-3"><IconSearch className="h-5 w-5" /></span>
              <p className="text-[15px] font-semibold tracking-[-0.01em]">Nothing matches “{dq}”</p>
              <p className="mt-1 text-[13px] text-text-3">Check the spelling, or try a word from the script itself.</p>
            </li>
          )}
          {items.length === 0 && !dq && !isLoading && (
            <li role="presentation" className="flex flex-col items-center px-6 py-12 text-center">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-text-3"><IconNote className="h-5 w-5" /></span>
              <p className="text-[15px] font-semibold tracking-[-0.01em]">Nothing to find yet</p>
              <p className="mt-1 text-[13px] text-text-3">Write your first note and it will show up here.</p>
            </li>
          )}
        </ul>

        <div className="hidden items-center gap-4 border-t border-border bg-surface-2/50 px-4 py-2.5 text-[11px] text-text-3 sm:flex">
          <span><kbd className="font-sans font-semibold">↑↓</kbd> navigate</span>
          <span><kbd className="font-sans font-semibold">↵</kbd> open</span>
          <span><kbd className="font-sans font-semibold">esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}
