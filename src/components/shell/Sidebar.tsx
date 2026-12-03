"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useFolders, useNotes } from "@/lib/client";
import { InlineInput } from "@/components/library/InlineInput";
import { Bone } from "@/components/library/Skeletons";
import { createFolderFromInput, lockApp } from "./actions";
import { useShell } from "./ShellContext";
import { IconCompose, IconFolder, IconInbox, IconLibrary, IconLock, IconPlus, IconSearch, IconTracker } from "./icons";

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export function Sidebar() {
  const pathname = usePathname();
  const { openSearch, newNote } = useShell();
  const { data: folders, isLoading } = useFolders();
  const { data: unfiled } = useNotes({ unfiled: true });
  const [adding, setAdding] = useState(false);
  const folderId = pathname.startsWith("/folders/") ? pathname.split("/")[2] : null;
  const mod = isMac() ? "⌘" : "Ctrl ";

  return (
    <nav aria-label="Library" className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-4 pb-2 pt-4">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-[13px] font-semibold text-white">C</span>
        <span className="text-[15px] font-semibold tracking-tight">Content</span>
      </div>

      <div className="space-y-0.5 px-2 pt-2">
        <button
          type="button"
          onClick={openSearch}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-text-2 transition-colors duration-150 hover:bg-surface-2 hover:text-text"
        >
          <IconSearch className="h-4 w-4" />
          <span className="flex-1 text-left">Search</span>
          <kbd suppressHydrationWarning className="text-[11px] text-text-3">{mod}K</kbd>
        </button>
        <button
          type="button"
          onClick={() => newNote(folderId)}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-text-2 transition-colors duration-150 hover:bg-surface-2 hover:text-text"
        >
          <IconCompose className="h-4 w-4" />
          <span className="flex-1 text-left">New note</span>
          <kbd suppressHydrationWarning className="text-[11px] text-text-3">{mod}N</kbd>
        </button>
        <NavItem href="/" active={pathname === "/"} icon={<IconLibrary className="h-4 w-4" />} label="Library" />
        <NavItem href="/tracker" active={pathname.startsWith("/tracker")} icon={<IconTracker className="h-4 w-4" />} label="Tracker" />
      </div>

      <div className="mt-5 flex items-center justify-between px-4 pb-1">
        <span className="text-xs font-medium text-text-3">Folders</span>
        <button
          type="button"
          onClick={() => setAdding(true)}
          aria-label="New folder"
          title="New folder"
          className="-mr-1.5 flex h-7 w-7 items-center justify-center rounded-md text-text-3 transition-colors duration-150 hover:bg-surface-2 hover:text-text"
        >
          <IconPlus className="h-4 w-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
        {isLoading && (
          <div className="space-y-2 px-2.5 py-1.5">
            <Bone className="h-4 w-3/4" />
            <Bone className="h-4 w-1/2" />
            <Bone className="h-4 w-2/3" />
          </div>
        )}
        {folders?.map((f) => (
          <NavItem
            key={f.id}
            href={`/folders/${f.id}`}
            active={folderId === f.id}
            icon={f.emoji ? <span className="w-4 text-center text-[15px] leading-none">{f.emoji}</span> : <IconFolder className="h-4 w-4" />}
            label={f.name}
            count={f.noteCount}
          />
        ))}
        {adding && (
          <div className="px-1 py-0.5">
            <InlineInput
              ariaLabel="Folder name"
              placeholder="🎬 Folder name"
              className="h-9 text-sm"
              onCancel={() => setAdding(false)}
              onCommit={async (v) => { setAdding(false); await createFolderFromInput(v); }}
            />
          </div>
        )}
        {folders && folders.length === 0 && !adding && (
          <button type="button" onClick={() => setAdding(true)} className="w-full rounded-lg px-2.5 py-2 text-left text-sm text-text-3 transition-colors duration-150 hover:bg-surface-2 hover:text-text-2">
            Create your first folder
          </button>
        )}
        <NavItem
          href="/unfiled"
          active={pathname === "/unfiled"}
          icon={<IconInbox className="h-4 w-4" />}
          label="Unfiled"
          count={unfiled?.length}
          muted
        />
      </div>

      <div className="border-t border-border px-2 py-2">
        <button
          type="button"
          onClick={() => void lockApp()}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-text-3 transition-colors duration-150 hover:bg-surface-2 hover:text-text-2"
        >
          <IconLock className="h-4 w-4" />
          Lock
        </button>
      </div>
    </nav>
  );
}

function NavItem({
  href, active, icon, label, count, muted,
}: { href: string; active: boolean; icon: React.ReactNode; label: string; count?: number; muted?: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150 ${
        active ? "bg-surface-2 font-medium text-text" : `${muted ? "text-text-2" : "text-text"} hover:bg-surface-2`
      }`}
    >
      <span className={active ? "text-text" : "text-text-2"}>{icon}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined && count > 0 && <span className="text-xs tabular-nums text-text-3">{count}</span>}
    </Link>
  );
}
