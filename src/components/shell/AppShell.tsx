"use client";
import "./shell.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNewNote } from "./actions";
import { QuickSearch } from "./QuickSearch";
import { ShellContext, type ShellApi } from "./ShellContext";
import { Sidebar } from "./Sidebar";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { IconLibrary, IconTracker } from "./icons";

/**
 * Desktop: fixed sidebar + scrolling content pane.
 * Phone: stacked screens, bottom tab bar (hidden inside the editor so writing gets the whole screen).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const createNote = useNewNote();
  const inEditor = pathname.startsWith("/notes/");
  const currentFolder = pathname.startsWith("/folders/") ? pathname.split("/")[2] : null;

  const newNote = useCallback((folderId?: string | null) => { void createNote(folderId); }, [createNote]);
  const api = useMemo<ShellApi>(() => ({ openSearch: () => setSearchOpen(true), newNote }), [newNote]);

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
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-border bg-bg md:block">
          <Sidebar />
        </aside>
        <main className={`min-w-0 flex-1 ${inEditor ? "" : "pb-[calc(64px+var(--safe-b))] md:pb-0"}`}>
          {!inEditor && <div className="px-4 pt-3 empty:hidden md:hidden"><InstallPrompt /></div>}
          {children}
        </main>
      </div>
      {!inEditor && <TabBar pathname={pathname} />}
      {searchOpen && <QuickSearch onClose={() => setSearchOpen(false)} />}
    </ShellContext.Provider>
  );
}

function TabBar({ pathname }: { pathname: string }) {
  const tracker = pathname.startsWith("/tracker");
  const tabs = [
    { href: "/", label: "Library", icon: IconLibrary, active: !tracker },
    { href: "/tracker", label: "Tracker", icon: IconTracker, active: tracker },
  ];
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/90 pb-[var(--safe-b)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto flex h-16 max-w-md">
        {tabs.map(({ href, label, icon: Icon, active }) => (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-150 ${active ? "text-accent" : "text-text-3"}`}
          >
            <Icon className="h-6 w-6" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** Static fallback rendered while URL-dependent parts of the shell resolve. Same geometry as the real shell. */
export function ShellFallback() {
  return (
    <div className="flex min-h-dvh w-full flex-1">
      <aside className="hidden h-dvh w-64 shrink-0 border-r border-border md:block" />
      <main className="min-w-0 flex-1" />
    </div>
  );
}
