"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useFolders, useNotes } from "@/lib/client";
import { accentClass, accentOf } from "@/lib/accent";
import { InlineInput } from "@/components/library/InlineInput";
import { Bone } from "@/components/library/Skeletons";
import { createFolderFromInput, lockApp } from "./actions";
import { useShell } from "./ShellContext";
import { ThemeControl } from "./ThemeControl";
import { IconCompose, IconInbox, IconLibrary, IconLock, IconPlus, IconSearch, IconTracker } from "./icons";

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export function Wordmark() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-accent text-on-accent shadow-[var(--shadow-sm)]">
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <path d="M6 8h12M6 12h8M6 16h10" />
        </svg>
      </span>
      <span className="text-[17px] font-bold leading-none tracking-[-0.02em]">
        Content <span className="font-serif font-normal italic text-text-2">tracker</span>
      </span>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { openSearch, newNote } = useShell();
  const { data: folders, isLoading } = useFolders();
  const { data: unfiled } = useNotes({ unfiled: true });
  const [adding, setAdding] = useState(false);
  const folderId = pathname.startsWith("/folders/") ? pathname.split("/")[2] : null;
  const mod = isMac() ? "⌘" : "Ctrl ";
  const kbd = "rounded-md border border-border bg-surface px-1.5 py-0.5 text-[10px] font-medium leading-none text-text-3";

  return (
    <nav aria-label="Library" className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-5"><Wordmark /></div>

      <div className="space-y-2 px-3">
        <button
          type="button"
          onClick={openSearch}
          className="flex h-10 w-full items-center gap-2.5 rounded-xl border border-border bg-surface-2/60 px-3 text-[13px] text-text-3 transition-colors duration-150 hover:border-border-strong hover:bg-surface-2 hover:text-text-2"
        >
          <IconSearch className="h-4 w-4" />
          <span className="flex-1 text-left">Search notes</span>
          <kbd suppressHydrationWarning className={kbd}>{mod}K</kbd>
        </button>
        <button
          type="button"
          onClick={() => newNote(folderId)}
          className="flex h-10 w-full items-center gap-2.5 rounded-xl bg-accent px-3 text-[14px] font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-hover"
        >
          <IconCompose className="h-4 w-4" />
          <span className="flex-1 text-left">New note</span>
          <kbd suppressHydrationWarning className="rounded-md bg-on-accent/15 px-1.5 py-0.5 text-[10px] font-medium leading-none">{mod}N</kbd>
        </button>
      </div>

      <div className="mt-4 space-y-0.5 px-3">
        <NavItem href="/" active={pathname === "/"} icon={<IconLibrary className="h-[18px] w-[18px]" />} label="Library" />
        <NavItem href="/tracker" active={pathname.startsWith("/tracker")} icon={<IconTracker className="h-[18px] w-[18px]" />} label="Tracker" />
      </div>

      <div className="mt-6 flex items-center justify-between px-5 pb-1.5">
        <span className="text-[12px] font-semibold text-text-3">Folders</span>
        <button
          type="button"
          onClick={() => setAdding(true)}
          aria-label="New folder"
          title="New folder"
          className="-mr-1.5 flex h-7 w-7 items-center justify-center rounded-lg text-text-3 transition-colors duration-150 hover:bg-surface-2 hover:text-text"
        >
          <IconPlus className="h-4 w-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
        {isLoading && (
          <div className="space-y-2.5 px-2.5 py-1.5">
            <Bone className="h-5 w-3/4" />
            <Bone className="h-5 w-1/2" />
            <Bone className="h-5 w-2/3" />
          </div>
        )}
        {folders?.map((f) => (
          <FolderItem
            key={f.id}
            href={`/folders/${f.id}`}
            accent={accentClass(accentOf(f))}
            active={folderId === f.id}
            emoji={f.emoji}
            label={f.name}
            count={f.noteCount}
          />
        ))}
        {adding && (
          <div className="px-1 py-0.5">
            <InlineInput
              ariaLabel="Folder name"
              placeholder="🎬 Folder name"
              className="h-9 text-[14px]"
              onCancel={() => setAdding(false)}
              onCommit={async (v) => { setAdding(false); await createFolderFromInput(v); }}
            />
          </div>
        )}
        {folders && folders.length === 0 && !adding && (
          <button type="button" onClick={() => setAdding(true)} className="w-full rounded-xl border border-dashed border-border-strong px-3 py-3 text-left text-[13px] text-text-3 transition-colors duration-150 hover:border-accent hover:text-accent">
            Create your first folder
          </button>
        )}
        <FolderItem
          href="/unfiled"
          accent={accentClass("slate")}
          active={pathname === "/unfiled"}
          icon={<IconInbox className="h-3.5 w-3.5" />}
          label="Unfiled"
          count={unfiled?.length}
        />
      </div>

      <div className="space-y-2 border-t border-border p-3">
        <ThemeControl />
        <button
          type="button"
          onClick={() => void lockApp()}
          className="flex h-9 w-full items-center gap-2.5 rounded-xl px-3 text-[13px] text-text-3 transition-colors duration-150 hover:bg-surface-2 hover:text-text-2"
        >
          <IconLock className="h-4 w-4" />
          Lock
        </button>
      </div>
    </nav>
  );
}

function NavItem({ href, active, icon, label }: { href: string; active: boolean; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] transition-colors duration-150 ${
        active ? "bg-surface-2 font-semibold text-text" : "text-text-2 hover:bg-surface-2/70 hover:text-text"
      }`}
    >
      <span className={active ? "text-accent" : ""}>{icon}</span>
      {label}
    </Link>
  );
}

/** A folder row that wears its own colour: a tinted tile with the emoji (or a dot) and the count. */
function FolderItem({
  href, accent, active, emoji, icon, label, count,
}: { href: string; accent: string; active: boolean; emoji?: string | null; icon?: React.ReactNode; label: string; count?: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`${accent} group flex h-10 items-center gap-3 rounded-xl border px-2 text-[14px] transition-colors duration-150 ${
        active
          ? "border-[var(--c-edge)] bg-[var(--c-tint)] font-semibold text-text"
          : "border-transparent text-text-2 hover:bg-surface-2/70 hover:text-text"
      }`}
    >
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] border border-[var(--c-edge)] bg-[var(--c-tint)] text-[var(--c)]`}
      >
        {emoji ? <span className="text-[13px] leading-none">{emoji}</span> : icon ?? <span className="h-2 w-2 rounded-full bg-[var(--c)]" />}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined && count > 0 && (
        <span className={`text-[12px] tabular-nums ${active ? "text-[var(--c)]" : "text-text-3"}`}>{count}</span>
      )}
    </Link>
  );
}
