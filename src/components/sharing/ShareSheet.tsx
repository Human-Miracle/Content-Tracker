"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Share, ShareKind } from "@/lib/api-types";
import { setShareComments, startShare, stopShare, useShareFor } from "@/lib/client";
import { relTime } from "@/components/library/format";
import { Sheet } from "@/components/shell/Sheet";
import {
  IconCheck,
  IconComment,
  IconCopy,
  IconExternal,
  IconEye,
  IconLink,
  IconShare,
} from "./icons";

/**
 * A modal sheet rather than an anchored Panel: this is the one place where a link is
 * handed out, it has to be reachable from three different triggers (the note header, a
 * folder's ⋯ menu, a folder page) and it carries a destructive confirm — so it wants the
 * focus trap, scroll lock and Escape handling `Sheet` already owns. A popover anchored to
 * a menu item that has just closed would have nothing to hang from.
 */

const shareUrl = (origin: string, token: string) => `${origin}/s/${token}`;

/** Both the primary button and the destructive one; `h-12` keeps thumbs happy at every width. */
const btnBase =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl text-[14px] font-semibold transition-colors duration-150 disabled:opacity-60";
const btnPrimary = `${btnBase} bg-accent text-on-accent hover:bg-accent-hover`;
const btnQuiet = `${btnBase} border border-border text-text-2 hover:bg-surface-2 hover:text-text`;

function Row({ children }: { children: React.ReactNode }) {
  return <div className="mt-3 grid grid-cols-2 gap-2">{children}</div>;
}

/** Reserved-height status line: errors and the "Copied" echo never push the buttons around. */
function StatusLine({ error, note }: { error: string | null; note: string | null }) {
  return (
    <p
      role={error ? "alert" : "status"}
      aria-live="polite"
      className={`min-h-[18px] px-0.5 pt-2 text-[12px] leading-[18px] ${error ? "text-warn" : "text-text-3"}`}
    >
      {error ?? note ?? ""}
    </p>
  );
}

function CommentToggle({
  on,
  busy,
  onChange,
}: {
  on: boolean;
  busy: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={busy}
      onClick={() => onChange(!on)}
      className="mt-4 flex w-full items-start gap-3 rounded-[16px] border border-border bg-surface-2 p-3 text-left transition-colors duration-150 hover:border-border-strong"
    >
      <span className="mt-0.5 text-text-2">
        <IconComment className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium text-text">Let people comment</span>
        <span className="mt-0.5 block text-[12px] leading-snug text-text-2">
          Readers can highlight a passage and leave a note on it, under a name they pick. They still
          can&apos;t change a word of it.
        </span>
      </span>
      {/* A real track-and-knob switch: the state has to be legible without reading the label. */}
      <span
        aria-hidden
        className={`mt-0.5 flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 ${
          on ? "bg-signal" : "bg-surface-3"
        }`}
      >
        <span
          className={`h-5 w-5 rounded-full bg-surface shadow-[var(--shadow-sm)] transition-transform duration-200 ease-[var(--ease)] ${
            on ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}

export function ShareSheet({
  kind,
  id,
  title,
  open,
  onClose,
}: {
  kind: ShareKind;
  id: string;
  title: string;
  open: boolean;
  onClose: () => void;
}) {
  if (!open || typeof document === "undefined") return null;
  // Portalled to the body on purpose: the triggers live inside a sticky header and a
  // transformed card, both of which would otherwise cage this overlay in their stacking
  // context and let the phone's floating bar sit on top of it.
  return createPortal(
    <ShareSheetBody kind={kind} id={id} title={title} onClose={onClose} />,
    document.body,
  );
}

function ShareSheetBody({
  kind,
  id,
  title,
  onClose,
}: {
  kind: ShareKind;
  id: string;
  title: string;
  onClose: () => void;
}) {
  const { share, isLoading } = useShareFor(kind, id);
  // Read lazily rather than in an effect: the body only ever mounts from a click, so the
  // window is always there and there is no server render of it to disagree with.
  const [origin] = useState(() => (typeof window === "undefined" ? "" : window.location.origin));
  const [canNativeShare] = useState(
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  /** Optimistic override for the toggle; cleared once the server's answer lands. */
  const [pendingComments, setPendingComments] = useState<boolean | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (copiedTimer.current) clearTimeout(copiedTimer.current); }, []);

  const thing = kind === "note" ? "note" : "folder";
  const url = share && origin ? shareUrl(origin, share.id) : "";
  const allowComments = pendingComments ?? share?.allowComments ?? true;

  const flashCopied = useCallback(() => {
    setCopied(true);
    if (copiedTimer.current) clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 2000);
  }, []);

  const copy = useCallback(async () => {
    if (!url) return;
    setError(null);
    try {
      await navigator.clipboard.writeText(url);
      flashCopied();
    } catch {
      // Clipboard access can be refused outright; leave the link selected so ⌘C still works.
      field.current?.select();
      setError("Couldn’t copy for you — the link is selected, press ⌘C.");
    }
  }, [url, flashCopied]);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      await startShare(kind, id);
    } catch {
      setError(`Couldn’t create a link for this ${thing}. Check your connection and try again.`);
    } finally {
      setBusy(false);
    }
  };

  const toggleComments = async (next: boolean) => {
    if (!share) return;
    setPendingComments(next);
    setError(null);
    try {
      await setShareComments(share.id, next);
    } catch {
      setError("Couldn’t save that. Your link is unchanged.");
    } finally {
      setPendingComments(null);
    }
  };

  const stop = async (token: string) => {
    setBusy(true);
    setError(null);
    try {
      await stopShare(token);
      setConfirming(false);
    } catch {
      setError("Couldn’t stop sharing. The link is still live.");
    } finally {
      setBusy(false);
    }
  };

  const nativeShare = async () => {
    if (!url) return;
    try {
      await navigator.share({ title, url });
    } catch {
      // A dismissed share sheet throws too, so this stays silent and just offers the fallback.
      void copy();
    }
  };

  return (
    <Sheet label={`Share ${thing}`} onClose={onClose}>
      <header className="pr-1">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-text">
          Share this {thing}
        </h2>
        <p className="mt-0.5 truncate text-[13px] text-text-3">{title || "Untitled"}</p>
      </header>

      {isLoading && !share ? (
        // Same block rhythm as the two real states, so opening the sheet never jumps.
        <div aria-hidden className="mt-4 animate-pulse">
          <div className="h-[52px] rounded-[16px] bg-surface-2" />
          <div className="mt-3 h-12 rounded-xl bg-surface-2" />
          <div className="mt-5 h-4 w-32 rounded bg-surface-2" />
        </div>
      ) : !share ? (
        <>
          <p className="mt-4 rounded-[16px] border border-border bg-surface-2 p-3 text-[13px] leading-snug text-text-2">
            Anyone with the link can read this — they can&apos;t edit it
            {kind === "folder" ? ", and they only see the notes in this folder." : "."}
          </p>
          <button type="button" autoFocus disabled={busy} onClick={() => void create()} className={`${btnPrimary} mt-3 w-full`}>
            <IconLink className="h-4 w-4" />
            {busy ? "Creating…" : "Create a link"}
          </button>
          <StatusLine error={error} note={null} />
        </>
      ) : confirming ? (
        <StopConfirm
          thing={thing}
          busy={busy}
          error={error}
          onCancel={() => { setConfirming(false); setError(null); }}
          onStop={() => void stop(share.id)}
        />
      ) : (
        <>
          {/* Selectable, read-only: the link is a secret you hand over, not something to retype. */}
          <div className="mt-4 flex items-center gap-2 rounded-[16px] border border-border bg-surface-2 py-1 pl-3 pr-1">
            <IconLink className="h-4 w-4 shrink-0 text-text-3" />
            <input
              ref={field}
              readOnly
              value={url}
              aria-label={`Link to this ${thing}`}
              onFocus={(e) => e.currentTarget.select()}
              className="h-10 min-w-0 flex-1 truncate bg-transparent text-[13px] text-text-2 outline-none selection:bg-signal-soft"
            />
          </div>

          <button type="button" autoFocus onClick={() => void copy()} className={`${btnPrimary} mt-3 w-full`}>
            {copied ? <IconCheck className="h-4 w-4" /> : <IconCopy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy link"}
          </button>

          <Row>
            {canNativeShare && (
              <button type="button" onClick={() => void nativeShare()} className={btnQuiet}>
                <IconShare className="h-4 w-4" /> Share…
              </button>
            )}
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className={`${btnQuiet} ${canNativeShare ? "" : "col-span-2"}`}
            >
              <IconExternal className="h-4 w-4" /> Open link
            </a>
          </Row>

          <StatusLine error={error} note={copied ? "The link is on your clipboard." : null} />

          <CommentToggle on={allowComments} busy={pendingComments !== null} onChange={(v) => void toggleComments(v)} />

          <ShareActivity share={share} />

          <div className="mt-4 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => { setConfirming(true); setError(null); }}
              className="flex h-11 w-full items-center justify-center rounded-xl text-[13px] font-medium text-danger transition-colors duration-150 hover:bg-danger/10"
            >
              Stop sharing
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

/** Quiet proof that the link went somewhere. Absent until it has actually been opened. */
function ShareActivity({ share }: { share: Share }) {
  if (share.viewCount < 1) {
    return (
      <p className="mt-4 flex items-center gap-1.5 px-0.5 text-[12px] text-text-3">
        <IconEye className="h-3.5 w-3.5" /> Not opened yet
      </p>
    );
  }
  return (
    <p className="mt-4 flex items-center gap-1.5 px-0.5 text-[12px] text-text-3">
      <IconEye className="h-3.5 w-3.5" />
      <span className="tabular-nums">
        {share.viewCount === 1 ? "Opened once" : `Opened ${share.viewCount} times`}
        {share.lastViewedAt
          ? share.viewCount === 1
            ? `, ${relTime(share.lastViewedAt)}`
            : ` · last opened ${relTime(share.lastViewedAt)}`
          : ""}
      </span>
    </p>
  );
}

/** Inline, in place of the sheet's body — same shape as FolderMenu's delete confirm. */
function StopConfirm({
  thing,
  busy,
  error,
  onCancel,
  onStop,
}: {
  thing: string;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onStop: () => void;
}) {
  return (
    <div className="mt-4">
      <p className="text-[14px] font-semibold text-text">Stop sharing this {thing}?</p>
      <p className="mt-1 text-[12px] leading-snug text-text-2">
        The link stops working for everyone who has it, straight away. You can share again later,
        but it will be a different link.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} className={btnQuiet}>
          Cancel
        </button>
        <button
          type="button"
          autoFocus
          disabled={busy}
          onClick={onStop}
          className={`${btnBase} bg-danger text-on-danger hover:opacity-90`}
        >
          {busy ? "Stopping…" : "Stop sharing"}
        </button>
      </div>
      <StatusLine error={error} note={null} />
    </div>
  );
}
