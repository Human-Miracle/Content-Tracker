"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFolders, useNotes } from "@/lib/client";
import { folderLabel, relTime } from "@/components/library/format";
import { IconFolder, IconNote, IconSearch } from "./icons";

type Item =
  | { kind: "folder"; id: string; label: string; sub: string; href: string }
  | { kind: "note"; id: string; label: string; sub: string; href: string; empty: boolean };

/** Cmd/Ctrl+K palette. Searches folder names locally and notes via the API. */
export function QuickSearch({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDq(q.trim()), 120);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    inputRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const { data: folders } = useFolders();
  const { data: notes, isLoading } = useNotes(dq ? { q: dq } : {});

  const items = useMemo<Item[]>(() => {
    const needle = dq.toLowerCase();
    const fs: Item[] = needle
      ? (folders ?? [])
          .filter((f) => f.name.toLowerCase().includes(needle))
          .slice(0, 4)
          .map((f) => ({ kind: "folder", id: f.id, label: folderLabel(f), sub: `${f.noteCount} notes`, href: `/folders/${f.id}` }))
      : [];
    const ns: Item[] = (notes ?? []).slice(0, needle ? 20 : 8).map((n) => ({
      kind: "note",
      id: n.id,
      label: n.title.trim() || "Untitled",
      empty: !n.title.trim(),
      sub: n.preview || relTime(n.updatedAt),
      href: `/notes/${n.id}`,
    }));
    return [...fs, ...ns];
  }, [dq, folders, notes]);

  const sel = Math.min(active, Math.max(0, items.length - 1));

  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const go = (it: Item | undefined) => {
    if (!it) return;
    onClose();
    router.push(it.href);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[max(12px,calc(var(--safe-t)+12px))] sm:px-4 sm:pt-[14vh]">
      <button type="button" aria-label="Close search" tabIndex={-1} onClick={onClose} className="absolute inset-0 animate-[fade_150ms_ease-out] cursor-default bg-black/25 backdrop-blur-[1px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search notes"
        className="relative flex max-h-[70vh] w-full max-w-xl animate-[pop_150ms_ease-out] flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-[0_12px_40px_-12px_rgba(0,0,0,0.25)]"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <IconSearch className="h-[18px] w-[18px] text-text-3" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              else if (e.key === "Enter") { e.preventDefault(); go(items[sel]); }
              else if (e.key === "Escape") { e.preventDefault(); onClose(); }
            }}
            placeholder="Search notes and folders"
            aria-label="Search"
            role="combobox"
            aria-expanded="true"
            aria-controls="qs-list"
            aria-activedescendant={items[sel] ? `qs-${sel}` : undefined}
            enterKeyHint="go"
            autoComplete="off"
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-text outline-none! placeholder:text-text-3"
          />
          <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-[11px] text-text-3 sm:block">esc</kbd>
        </div>
        <ul ref={listRef} id="qs-list" role="listbox" className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {!dq && items.length > 0 && <li className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-text-3">Recent</li>}
          {items.map((it, i) => (
            <li
              key={`${it.kind}-${it.id}`}
              id={`qs-${i}`}
              data-idx={i}
              role="option"
              aria-selected={i === sel}
              onMouseMove={() => setActive(i)}
              onClick={() => go(it)}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 transition-colors duration-150 ${i === sel ? "bg-surface-2" : ""}`}
            >
              {it.kind === "folder" ? <IconFolder className="h-4 w-4 text-text-3" /> : <IconNote className="h-4 w-4 text-text-3" />}
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-sm font-medium ${it.kind === "note" && it.empty ? "text-text-3" : "text-text"}`}>{it.label}</span>
                <span className="block truncate text-xs text-text-3">{it.sub}</span>
              </span>
            </li>
          ))}
          {items.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-text-3">
              {isLoading ? " " : dq ? `Nothing matches “${dq}”` : "No notes yet"}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
