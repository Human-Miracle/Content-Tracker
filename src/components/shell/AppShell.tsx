"use client";
import "./shell.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { refreshEverything } from "@/lib/client";
import { watchSystemTheme } from "@/lib/theme";
import { useNewNote } from "./actions";
import { PullToRefresh } from "./PullToRefresh";
import { QuickSearch } from "./QuickSearch";
import { SettingsSheet } from "./SettingsSheet";
import { ShellContext, type ShellApi } from "./ShellContext";
import { PoweredBy } from "./PoweredBy";
import { Sidebar } from "./Sidebar";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { IconCompose, IconLibrary, IconSearch, IconSliders, IconTracker } from "./icons";

/**
 * Desktop: fixed sidebar + scrolling content pane.
 * Phone: stacked screens, floating pill bar (hidden inside the editor so writing gets the whole screen).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const createNote = useNewNote();
  const mainRef = useRef<HTMLElement>(null);
  const inEditor = pathname.startsWith("/notes/");
  const currentFolder = pathname.startsWith("/folders/") ? pathname.split("/")[2] : null;

  const newNote = useCallback((folderId?: string | null) => { void createNote(folderId); }, [createNote]);
  const api = useMemo<ShellApi>(
    () => ({ openSearch: () => setSearchOpen(true), openSettings: () => setSettingsOpen(true), newNote }),
    [newNote],
  );

  useEffect(() => watchSystemTheme(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      const k = e.key.toLowerCase();
      if (k === "k") { e.preventDefault(); setSearchOpen((o) => !o); }
      else if (k === "n") { e.preventDefault(); newNote(currentFolder); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newNote, currentFolder]);

  return (
    <ShellContext.Provider value={api}>
      <div className="flex min-h-dvh w-full flex-1">
        <aside className="sticky top-0 hidden h-dvh w-[17rem] shrink-0 border-r border-border bg-bg md:block">
          <Sidebar />
        </aside>
        {/* 96px = pill (64) + its 12px lift + 20px of air, so the last row never hides behind it. */}
        <main ref={mainRef} className={`min-w-0 flex-1 ${inEditor ? "" : "pb-[calc(96px+var(--safe-b))] md:pb-0"}`}>
          {children}
          {/* Desktop carries this in the sidebar footer; on a phone it rides under the content. */}
          <PoweredBy className="px-4 pb-8 pt-10 md:hidden" />
        </main>
      </div>
      {!inEditor && (
        <TabBar
          pathname={pathname}
          onSearch={() => setSearchOpen(true)}
          onSettings={() => setSettingsOpen(true)}
          onNew={() => newNote(currentFolder)}
        />
      )}
      {/* Not in the editor: a thumb dragging down there is selecting text, not asking for news.
          Nothing in the editor is stale anyway — it saves as you type. */}
      {!inEditor && <PullToRefresh onRefresh={refreshEverything} content={() => mainRef.current} />}
      {!inEditor && <InstallPrompt />}
      {searchOpen && <QuickSearch onClose={() => setSearchOpen(false)} />}
      {settingsOpen && <SettingsSheet onClose={() => setSettingsOpen(false)} />}
    </ShellContext.Provider>
  );
}

function TabBar({ pathname, onSearch, onSettings, onNew }: { pathname: string; onSearch: () => void; onSettings: () => void; onNew: () => void }) {
  const tracker = pathname.startsWith("/tracker");
  return (
    <nav
      aria-label="Primary"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(12px,var(--safe-b))] md:hidden"
    >
      <div className="pointer-events-auto grid h-16 w-full max-w-[360px] grid-cols-5 items-center rounded-full border border-border bg-surface/90 px-1.5 shadow-[var(--shadow-lg)] backdrop-blur-xl backdrop-saturate-150">
        <Tab href="/" label="Library" icon={<IconLibrary className="h-[22px] w-[22px]" />} active={!tracker} />
        <Tab label="Search" icon={<IconSearch className="h-[22px] w-[22px]" />} onClick={onSearch} />
        <button
          type="button"
          onClick={onNew}
          aria-label="New note"
          className="mx-auto flex h-[52px] w-[52px] items-center justify-center rounded-full bg-accent text-on-accent shadow-[var(--shadow-md)] transition-transform duration-200 ease-[var(--ease)] active:scale-90"
        >
          <IconCompose className="h-6 w-6" />
        </button>
        <Tab href="/tracker" label="Tracker" icon={<IconTracker className="h-[22px] w-[22px]" />} active={tracker} />
        <Tab label="Settings" icon={<IconSliders className="h-[22px] w-[22px]" />} onClick={onSettings} />
      </div>
    </nav>
  );
}

function Tab({ href, label, icon, active, onClick }: { href?: string; label: string; icon: React.ReactNode; active?: boolean; onClick?: () => void }) {
  const cls = `flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors duration-150 ${active ? "text-signal" : "text-text-3"}`;
  const inner = (
    <>
      <span className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors duration-200 ${active ? "bg-signal-soft" : ""}`}>{icon}</span>
      {label}
    </>
  );
  return href ? (
    <Link href={href} aria-current={active ? "page" : undefined} className={cls}>{inner}</Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>{inner}</button>
  );
}

/** Static fallback rendered while URL-dependent parts of the shell resolve. Same geometry as the real shell. */
export function ShellFallback() {
  return (
    <div className="flex min-h-dvh w-full flex-1">
      <aside className="hidden h-dvh w-[17rem] shrink-0 border-r border-border md:block" />
      <main className="min-w-0 flex-1" />
    </div>
  );
}
