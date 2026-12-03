"use client";
import Link from "next/link";
import { useShell } from "@/components/shell/ShellContext";
import { IconChevronLeft, IconCompose, IconSearch } from "@/components/shell/icons";

export const iconBtn =
  "flex h-11 w-11 items-center justify-center rounded-full text-text-2 transition-colors duration-150 hover:bg-surface-2 hover:text-text active:bg-surface-2";

/** Page title row. On phone it also carries back / search / compose since there's no sidebar. */
export function PageHeader({
  title,
  back,
  actions,
  newNoteFolderId,
  sub,
}: {
  title: React.ReactNode;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
  newNoteFolderId?: string | null;
  sub?: React.ReactNode;
}) {
  const { openSearch, newNote } = useShell();
  return (
    <header className="pt-[var(--safe-t)]">
      {back && (
        <div className="-ml-3 flex h-11 items-center md:hidden">
          <Link href={back.href} className="flex h-11 items-center gap-0.5 pr-3 pl-1.5 text-[15px] text-accent">
            <IconChevronLeft className="h-5 w-5" />
            {back.label}
          </Link>
        </div>
      )}
      <div className={`flex items-center gap-2 ${back ? "pt-1 md:pt-8" : "pt-6 md:pt-8"}`}>
        <h1 className="min-w-0 flex-1 text-[26px] font-semibold leading-tight tracking-tight">{title}</h1>
        <div className="-mr-2 flex items-center">
          {actions}
          <button type="button" onClick={openSearch} aria-label="Search" className={`${iconBtn} md:hidden`}>
            <IconSearch />
          </button>
          <button type="button" onClick={() => newNote(newNoteFolderId)} aria-label="New note" className={`${iconBtn} md:hidden`}>
            <IconCompose />
          </button>
        </div>
      </div>
      {sub && <div className="mt-1 text-sm text-text-2">{sub}</div>}
    </header>
  );
}

export function SectionHead({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex h-8 items-center justify-between">
      <h2 className="text-xs font-medium uppercase tracking-wide text-text-3">{title}</h2>
      {action}
    </div>
  );
}

export const textBtn =
  "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-accent transition-colors duration-150 hover:bg-accent-soft";
