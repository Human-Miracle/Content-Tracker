"use client";
import Link from "next/link";
import { IconChevronLeft } from "@/components/shell/icons";

/** Shared round icon-button look for header actions. Matches IconButton `ghost`/`md`. */
export const iconBtn =
  "relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-2 transition-colors duration-150 hover:bg-surface-2 hover:text-text active:bg-surface-2";

/**
 * Page title row. Big, confident title; a quiet meta line under it; actions at the right.
 *
 * `newNoteFolderId` is kept in the signature for the other screens that pass it — the
 * shell's floating bar already owns "new note" on a phone, so the header no longer
 * duplicates it.
 */
export function PageHeader(props: {
  title: React.ReactNode;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
  newNoteFolderId?: string | null;
  sub?: React.ReactNode;
}) {
  const { title, back, actions, sub } = props;
  return (
    <header className="pt-[var(--safe-t)]">
      {/* Shown at every width: on a desktop the sidebar is a shortcut, not a way back. */}
      {back && (
        <div className="-ml-2 flex h-11 items-center">
          <Link
            href={back.href}
            className="inline-flex h-11 items-center gap-0.5 rounded-full pr-3 pl-1.5 text-[14px] font-medium text-text-2 transition-colors duration-150 hover:text-text"
          >
            <IconChevronLeft className="h-5 w-5" />
            {back.label}
          </Link>
        </div>
      )}
      <div className={`flex items-start gap-2 ${back ? "pt-1 md:pt-2" : "pt-7 md:pt-10"}`}>
        <div className="min-w-0 flex-1">
          <h1 className="min-w-0 text-[28px] font-bold leading-[1.1] tracking-[-0.02em] sm:text-[34px]">{title}</h1>
          {sub !== undefined && <div className="mt-2 min-h-[18px] text-[13px] leading-[18px] text-text-2">{sub}</div>}
        </div>
        {actions && <div className="-mr-1.5 flex shrink-0 items-center gap-0.5 pt-0.5">{actions}</div>}
      </div>
    </header>
  );
}

/** Sentence-case section heading with an optional action on the right. */
export function SectionHead({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
      <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-text">{title}</h2>
      {action}
    </div>
  );
}

export const textBtn =
  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-signal transition-colors duration-150 hover:bg-signal-soft";
