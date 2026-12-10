"use client";
/**
 * The furniture every public screen wears.
 *
 * A visitor gets the mark, the folder they were given, and nothing else: no navigation into
 * the app, no sign of what else exists. The bar is the only chrome, and it is deliberately
 * thinner and quieter than the app's own header — this is someone else's writing, read on
 * loan.
 */
import Link from "next/link";
import type { AccentKey } from "@/lib/accent";
import { accentClass, accentOf } from "@/lib/accent";
import { Mark } from "@/components/shell/Mark";
import { PoweredBy } from "@/components/shell/PoweredBy";
import { IconChevronLeft, IconComment, IconFolder } from "@/components/shell/icons";

export type ShareFolder = { name: string; emoji: string | null; color: AccentKey | null };

/**
 * A shared folder arrives without its id — deliberately, since a visitor must not be handed
 * one — so a folder that never had a colour picked is seeded from its name instead. Stable
 * for the visitor, and the only input a public payload carries.
 */
export function shareAccent(folder: ShareFolder | null): AccentKey {
  // The server resolves the colour for us (see sharedFolder in lib/queries.ts), so a visitor
  // sees the folder in the same colour the owner does. The fallback is for an older payload.
  return folder?.color ?? accentOf(null);
}

/** The folder's emoji on its own tint, or a folder glyph when it hasn't got one. */
export function FolderMark({ emoji, size = 22 }: { emoji: string | null; size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size * 0.62) }}
      className="inline-flex shrink-0 items-center justify-center rounded-[7px] border border-[var(--c-edge)] bg-[var(--c-tint)] leading-none text-[var(--c)]"
    >
      {emoji ?? <IconFolder className="h-[62%] w-[62%]" />}
    </span>
  );
}

/**
 * The bar. The folder chip doubles as the way back when there is one to go back to, so a
 * note inside a shared folder never needs a second row of chrome on a phone.
 */
export function ShareBar({
  folder,
  accent,
  backHref,
  comments,
  measure = "wide",
}: {
  folder: ShareFolder | null;
  accent: AccentKey;
  /** Lines the bar's contents up with the column underneath it. */
  measure?: "note" | "wide";
  /** Set on a note inside a shared folder: the chip becomes the way back to the index. */
  backHref?: string;
  comments?: { count: number; open: boolean; onToggle: () => void };
}) {
  const label = folder ? `${folder.emoji ? `${folder.emoji} ` : ""}${folder.name}` : null;
  const chipBase =
    "inline-flex h-8 min-w-0 max-w-[46vw] items-center gap-1.5 rounded-full border border-[var(--c-edge)] bg-[var(--c-tint)] pr-3 text-[13px] font-medium text-[var(--c)] sm:max-w-[320px]";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/85 pt-[var(--safe-t)] backdrop-blur-md">
      <div
        className={`mx-auto flex h-14 w-full items-center gap-2.5 ${
          measure === "note" ? "max-w-[744px] px-5 sm:px-8" : "max-w-5xl px-4 sm:px-6"
        }`}
      >
        <Mark className="h-7 w-7 shrink-0" title="Content Tracker" />

        {folder && (
          <span className={accentClass(accent)}>
            {backHref ? (
              <Link
                href={backHref}
                aria-label={`Back to ${folder.name}`}
                className={`${chipBase} pl-1 transition-colors duration-150 hover:bg-[var(--c-edge)]`}
              >
                <IconChevronLeft className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{label}</span>
              </Link>
            ) : (
              <span className={`${chipBase} pl-2.5`}>
                <FolderMark emoji={folder.emoji} size={18} />
                <span className="truncate">{folder.name}</span>
              </span>
            )}
          </span>
        )}

        {comments && (
          <button
            type="button"
            onClick={comments.onToggle}
            aria-pressed={comments.open}
            aria-label={
              comments.count === 1 ? "1 comment thread" : `${comments.count} comment threads`
            }
            className={`ml-auto inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors duration-150 ${
              comments.open
                ? "border-transparent bg-signal-soft text-signal"
                : "border-border bg-surface text-text-2 hover:border-text-3 hover:text-text"
            }`}
          >
            <IconComment className="h-[17px] w-[17px]" />
            <span className="tabular-nums">{comments.count}</span>
          </button>
        )}
      </div>
    </header>
  );
}

/** The signature at the foot of every public screen. */
export function ShareFoot({ className = "" }: { className?: string }) {
  return <PoweredBy className={`pb-[calc(var(--safe-b)+20px)] pt-8 ${className}`} />;
}

/**
 * Dead link. It says the one true thing and stops: never what used to be there, never
 * whether the link was ever real, never a way into the app.
 */
export function Unavailable() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-bg px-6 py-[calc(var(--safe-t)+40px)]">
      <div className="rise flex w-full max-w-[380px] flex-col items-center text-center">
        <Mark className="h-11 w-11" title="Content Tracker" />
        <h1 className="mt-7 text-[24px] font-bold leading-[1.15] tracking-[-0.02em] text-text sm:text-[28px]">
          This link isn&apos;t available
        </h1>
        <p className="mt-3 max-w-[32ch] text-[14px] leading-[1.6] text-text-2">
          It may have been switched off, or the address was copied without its last few
          characters. Ask whoever sent it for a fresh link.
        </p>
        <span aria-hidden className="mt-8 h-px w-16 bg-border-strong" />
      </div>
      <ShareFoot className="mt-8 pt-0" />
    </main>
  );
}
