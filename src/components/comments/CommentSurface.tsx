"use client";
/**
 * Highlights, and the conversation hanging off them.
 *
 * One component serves both sides of a share: the visitor reading a read-only copy and the owner
 * in their own editor. What differs is only what the host allows — `canComment` puts a composer
 * on screen, `canResolve` puts resolve and delete on a thread — so the two never drift apart.
 */
import "./comments.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import type { Comment, CommentAnchor } from "@/lib/api-types";
import { makeAnchor, quoteLabel } from "@/lib/anchor";
import { MAX_COMMENT } from "@/lib/api-types";
import { relTime } from "@/components/library/format";
import { IconButton } from "@/components/ui/IconButton";
import { IconCheck, IconClose, IconComment, IconReturn, IconTrash } from "@/components/shell/icons";
import { setHighlights, type HighlightSpan } from "./highlights";
import { buildThreads, openThreadCount, type Thread } from "./threads";

export { openThreadCount };

export type CommentsApi = {
  comments: Comment[];
  /** False leaves the highlights and the reading, and takes away every way to add to it. */
  canComment: boolean;
  /** Owner only: resolve and delete. */
  canResolve: boolean;
  create(input: { body: string; authorName: string; parentId?: string | null; anchor?: CommentAnchor }): Promise<void>;
  resolve?(id: string, resolved: boolean): Promise<void>;
  remove?(id: string): Promise<void>;
};

type Props = {
  editor: Editor | null;
  api: CommentsApi;
  /** The reader's remembered name, "" when they have not given one yet. */
  name: string;
  onName: (n: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Render our own selection button. The owner's editor already has a formatting bar, so it
   * passes false and drives `pendingAnchor` from there instead of stacking two bubbles.
   */
  bubble?: boolean;
  pendingAnchor?: CommentAnchor | null;
  onPendingAnchor?: (a: CommentAnchor | null) => void;
};

const RAIL_WIDTH = 360;
/** Wide enough that the rail can sit beside the writing instead of over it. */
const RAIL_QUERY = "(min-width: 1024px)";

export function CommentSurface({
  editor,
  api,
  name,
  onName,
  open,
  onOpenChange,
  bubble = true,
  pendingAnchor,
  onPendingAnchor,
}: Props) {
  const [ownPending, setOwnPending] = useState<CommentAnchor | null>(null);
  const pending = bubble ? ownPending : (pendingAnchor ?? null);
  const setPending = useCallback(
    (a: CommentAnchor | null) => (bubble ? setOwnPending(a) : onPendingAnchor?.(a)),
    [bubble, onPendingAnchor],
  );

  const [activeId, setActiveId] = useState<string | null>(null);
  const [docTick, setDocTick] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);

  // The document moves under the comments while the owner types; re-anchor on a trailing edge
  // so a long sentence costs one pass, not one per keystroke.
  useEffect(() => {
    if (!editor) return;
    let timer = 0;
    const onUpdate = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setDocTick((t) => t + 1), 400);
    };
    editor.on("update", onUpdate);
    return () => {
      window.clearTimeout(timer);
      editor.off("update", onUpdate);
    };
  }, [editor]);

  const threads = useMemo(
    () => buildThreads(editor?.state.doc ?? null, api.comments),
    // docTick stands in for the document's identity: the doc object is mutated in place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editor, api.comments, docTick],
  );
  const openThreads = useMemo(() => threads.filter((t) => !t.resolved), [threads]);
  const resolvedThreads = useMemo(() => threads.filter((t) => t.resolved), [threads]);

  // Paint the wash. Resolved threads leave the text alone — they have been dealt with.
  const painted = useRef("");
  useEffect(() => {
    if (!editor) return;
    const spans: HighlightSpan[] = [];
    for (const t of openThreads) {
      if (t.range) spans.push({ id: t.id, from: t.range.from, to: t.range.to, active: t.id === activeId });
    }
    if (pending && pending.from < pending.to) {
      spans.push({ id: "__pending", from: pending.from, to: pending.to, active: true });
    }
    // Dispatching costs a render, so only do it when the picture actually changed. A host that
    // rebuilds its api object every render would otherwise put us in a loop.
    const key = spans.map((s) => `${s.id}:${s.from}:${s.to}:${s.active ? 1 : 0}`).join("|");
    if (key === painted.current) return;
    painted.current = key;
    setHighlights(editor, spans);
  }, [editor, openThreads, activeId, pending]);

  // Tapping a highlight is the natural way in, so it opens the rail on that thread.
  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("[data-comment]");
      const id = el?.getAttribute("data-comment");
      if (!id || id === "__pending") return;
      setActiveId(id);
      onOpenChange(true);
    };
    dom.addEventListener("click", onClick);
    return () => dom.removeEventListener("click", onClick);
  }, [editor, onOpenChange]);

  // Bring the chosen thread into view in the rail.
  useEffect(() => {
    if (!open || !activeId) return;
    const el = railRef.current?.querySelector(`[data-thread="${CSS.escape(activeId)}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [open, activeId]);

  // From lg up the rail sits beside the page rather than over it. Padding the body is the one
  // lever that works for both hosts without either of them knowing the rail exists.
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia(RAIL_QUERY);
    const apply = () => {
      document.body.style.paddingRight = mq.matches ? `${RAIL_WIDTH}px` : "";
    };
    apply();
    mq.addEventListener("change", apply);
    return () => {
      mq.removeEventListener("change", apply);
      document.body.style.paddingRight = "";
    };
  }, [open]);

  // A pending highlight has nowhere to live but the rail, so opening one opens the other.
  useEffect(() => {
    if (pending) onOpenChange(true);
  }, [pending, onOpenChange]);

  /**
   * Where the "Comment" button floats, when we are the one offering it.
   *
   * Read from the browser's own selection rather than the editor's: a read-only view has
   * contenteditable off, so ProseMirror never sees the selection at all and anything built
   * on `editor.state.selection` would simply never appear for a visitor. posAtDOM maps back
   * into document positions, which works whether or not the view is editable.
   */
  const [selection, setSelection] = useState<{ from: number; to: number; x: number; y: number } | null>(null);
  const offerButton = bubble && api.canComment;

  useEffect(() => {
    if (!offerButton || !editor) return;
    const dom = editor.view.dom;

    const read = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return setSelection(null);
      const range = sel.getRangeAt(0);
      if (!dom.contains(range.commonAncestorContainer)) return setSelection(null);
      try {
        const from = editor.view.posAtDOM(range.startContainer, range.startOffset);
        const to = editor.view.posAtDOM(range.endContainer, range.endOffset);
        const lo = Math.min(from, to);
        const hi = Math.max(from, to);
        if (lo >= hi) return setSelection(null);
        const r = range.getBoundingClientRect();
        if (!r.width && !r.height) return setSelection(null);
        setSelection({ from: lo, to: hi, x: r.left + r.width / 2, y: r.bottom });
      } catch {
        // The selection ran outside the document (a stale node mid-render). Offer nothing.
        setSelection(null);
      }
    };

    // Act when a selection is finished, not on every character the pointer drags over.
    const later = () => window.setTimeout(read, 10);
    document.addEventListener("pointerup", later);
    document.addEventListener("keyup", later);
    document.addEventListener("selectionchange", later);
    return () => {
      document.removeEventListener("pointerup", later);
      document.removeEventListener("keyup", later);
      document.removeEventListener("selectionchange", later);
    };
  }, [offerButton, editor]);

  // A button pinned to a rect has no business surviving a scroll.
  useEffect(() => {
    if (!selection) return;
    const drop = () => setSelection(null);
    window.addEventListener("scroll", drop, true);
    window.addEventListener("resize", drop);
    return () => {
      window.removeEventListener("scroll", drop, true);
      window.removeEventListener("resize", drop);
    };
  }, [selection]);

  const startComment = useCallback(() => {
    if (!editor) return;
    const range = selection ?? (editor.state.selection.from < editor.state.selection.to ? editor.state.selection : null);
    if (!range) return;
    setPending(makeAnchor(editor.state.doc, range.from, range.to));
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  }, [editor, selection, setPending]);

  const focusRange = useCallback(
    (t: Thread) => {
      setActiveId(t.id);
      if (!editor || !t.range) return;
      const node = editor.view.domAtPos(t.range.from).node;
      const el = node instanceof HTMLElement ? node : node.parentElement;
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
    },
    [editor],
  );

  if (!editor) return null;

  const total = openThreads.length;

  return (
    <>
      {offerButton && selection && !pending && (
        <div
          className="pointer-events-none fixed z-40"
          style={{
            // Clamped so the button never hangs off either edge on a narrow screen.
            left: Math.min(Math.max(selection.x, 76), window.innerWidth - 76),
            top: Math.min(selection.y + 10, window.innerHeight - 64),
            transform: "translateX(-50%)",
          }}
        >
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={startComment}
            className="ed-bubble pointer-events-auto flex h-11 items-center gap-2 rounded-full border border-border-strong bg-surface px-4 text-[14px] font-semibold text-text shadow-[var(--shadow-lg)]"
          >
            <IconComment className="h-4 w-4 text-signal" />
            Comment
          </button>
        </div>
      )}

      {open && (
        <>
          {/* The phone sheet dims the page; the desktop rail does not, because the writing
              beside it stays readable and often is the thing being discussed. */}
          <div
            aria-hidden
            onPointerDown={() => onOpenChange(false)}
            className="ed-fade fixed inset-0 z-40 bg-text/25 lg:hidden"
          />
          <aside
            ref={railRef}
            role="complementary"
            aria-label="Comments"
            className="cmt-rail fixed inset-x-0 bottom-0 z-50 flex max-h-[76dvh] flex-col rounded-t-[22px] border border-b-0 border-border bg-surface shadow-[var(--shadow-lg)] lg:inset-y-0 lg:left-auto lg:right-0 lg:max-h-none lg:w-[360px] lg:rounded-none lg:border-b lg:border-l lg:border-r-0 lg:border-t-0"
          >
            <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 pl-4 lg:h-16 lg:pt-[var(--safe-t)]">
              <span aria-hidden className="absolute inset-x-0 top-1.5 mx-auto h-1 w-9 rounded-full bg-border-strong lg:hidden" />
              <h2 className="flex-1 text-[15px] font-semibold tracking-[-0.01em] text-text">
                Comments
                {total > 0 && <span className="ml-1.5 text-[13px] font-normal text-text-3">{total}</span>}
              </h2>
              <IconButton label="Close comments" size="sm" onClick={() => onOpenChange(false)}>
                <IconClose className="h-4 w-4" />
              </IconButton>
            </header>

            <div className="flex-1 overflow-y-auto overscroll-contain px-3 pb-[calc(var(--safe-b)+14px)] pt-3">
              {pending && (
                <NewComment
                  anchor={pending}
                  name={name}
                  onName={onName}
                  onCancel={() => setPending(null)}
                  onPost={async (body, authorName) => {
                    await api.create({ body, authorName, anchor: pending });
                    setPending(null);
                  }}
                />
              )}

              {!pending && openThreads.length === 0 && (
                <Empty canComment={api.canComment} allResolved={resolvedThreads.length > 0} />
              )}

              <ul className={openThreads.length ? "space-y-2.5" : "hidden"}>
                {openThreads.map((t) => (
                  <li key={t.id}>
                    <ThreadCard
                      thread={t}
                      api={api}
                      name={name}
                      onName={onName}
                      active={t.id === activeId}
                      onFocus={() => focusRange(t)}
                    />
                  </li>
                ))}
              </ul>

              {resolvedThreads.length > 0 && (
                <details className="mt-4 border-t border-border pt-3">
                  <summary className="cursor-pointer list-none text-[12px] font-semibold uppercase tracking-[0.08em] text-text-3 outline-none">
                    Resolved · {resolvedThreads.length}
                  </summary>
                  <ul className="mt-2.5 space-y-2.5 opacity-70">
                    {resolvedThreads.map((t) => (
                      <li key={t.id}>
                        <ThreadCard thread={t} api={api} name={name} onName={onName} active={false} onFocus={() => focusRange(t)} />
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </aside>
        </>
      )}
    </>
  );
}

function Empty({ canComment, allResolved }: { canComment: boolean; allResolved: boolean }) {
  return (
    <div className="px-3 py-9 text-center">
      <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-text-3">
        {allResolved ? <IconCheck className="h-5 w-5" /> : <IconComment className="h-5 w-5" />}
      </span>
      <p className="text-[14px] font-semibold text-text">
        {allResolved ? "All caught up" : "No comments yet"}
      </p>
      <p className="mx-auto mt-1 max-w-[26ch] text-[13px] leading-snug text-text-3">
        {allResolved
          ? "Everything here has been resolved."
          : canComment
            ? "Select any line to leave one."
            : "Nothing has been left on this yet."}
      </p>
    </div>
  );
}

function Quote({ text }: { text: string }) {
  if (!text.trim()) return null;
  return (
    <p className="mb-2 border-l-2 border-[var(--cmt-rule)] pl-2.5 font-serif text-[13px] italic leading-snug text-text-2">
      {quoteLabel(text, 120)}
    </p>
  );
}

const fieldClass =
  "w-full resize-none rounded-xl border border-border bg-bg px-3 py-2.5 text-[16px] leading-snug text-text outline-none transition-colors duration-150 placeholder:text-text-3 focus:border-signal sm:text-[14px]";

/** The composer for a brand-new thread. Asks for a name once, then never again on this device. */
function NewComment({
  anchor,
  name,
  onName,
  onCancel,
  onPost,
}: {
  anchor: CommentAnchor;
  name: string;
  onName: (n: string) => void;
  onCancel: () => void;
  onPost: (body: string, authorName: string) => Promise<void>;
}) {
  const [body, setBody] = useState("");
  const [who, setWho] = useState(name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (name ? bodyRef : nameRef).current?.focus();
  }, [name]);

  const submit = async () => {
    const b = body.trim();
    const w = who.trim();
    if (!b || !w || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (w !== name) onName(w);
      await onPost(b, w);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't send");
      setBusy(false);
    }
  };

  return (
    <div className="cmt-card-in mb-3 rounded-2xl border border-signal bg-signal-soft p-3">
      <Quote text={anchor.quote} />
      {!name && (
        <input
          ref={nameRef}
          value={who}
          onChange={(e) => setWho(e.target.value)}
          placeholder="Your name"
          aria-label="Your name"
          maxLength={60}
          enterKeyHint="next"
          className={`${fieldClass} mb-2`}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); bodyRef.current?.focus(); } }}
        />
      )}
      <textarea
        ref={bodyRef}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        maxLength={MAX_COMMENT}
        placeholder="What do you think?"
        aria-label="Comment"
        className={fieldClass}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); void submit(); }
          if (e.key === "Escape") { e.preventDefault(); onCancel(); }
        }}
      />
      {error && <p role="alert" className="mt-1.5 text-[12px] text-danger">{error}</p>}
      <div className="mt-2.5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-10 rounded-xl px-3 text-[13px] font-medium text-text-2 transition-colors duration-150 hover:bg-surface-2 hover:text-text sm:h-9"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={!body.trim() || !who.trim() || busy}
          className="h-10 rounded-xl bg-accent px-4 text-[13px] font-semibold text-on-accent transition-[background-color,opacity] duration-150 hover:bg-accent-hover disabled:opacity-45 sm:h-9"
        >
          {busy ? "Sending…" : "Comment"}
        </button>
      </div>
    </div>
  );
}

function ThreadCard({
  thread,
  api,
  name,
  onName,
  active,
  onFocus,
}: {
  thread: Thread;
  api: CommentsApi;
  name: string;
  onName: (n: string) => void;
  active: boolean;
  onFocus: () => void;
}) {
  const [replying, setReplying] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const orphaned = !thread.range && !!thread.root.anchor.quote;

  return (
    <article
      data-thread={thread.id}
      aria-current={active ? "true" : undefined}
      className={`rounded-2xl border bg-surface p-3 transition-colors duration-150 ${
        active ? "border-signal shadow-[var(--shadow-md)]" : "border-border"
      }`}
    >
      <button
        type="button"
        onClick={onFocus}
        className="-m-1 mb-1 block w-[calc(100%+0.5rem)] rounded-lg p-1 text-left"
        aria-label="Show this passage in the note"
      >
        <Quote text={thread.root.anchor.quote} />
        {orphaned && (
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.06em] text-text-3">
            This passage has since been rewritten
          </p>
        )}
      </button>

      <Entry comment={thread.root} />
      {thread.replies.map((r) => (
        <div key={r.id} className="mt-3 border-l border-border pl-3">
          <Entry comment={r} />
        </div>
      ))}

      {replying ? (
        <div className="mt-2.5">
          <ReplyBox
            name={name}
            onName={onName}
            onCancel={() => setReplying(false)}
            onPost={async (body, authorName) => {
              await api.create({ body, authorName, parentId: thread.id });
              setReplying(false);
            }}
          />
        </div>
      ) : confirming ? (
        <div className="mt-2.5 rounded-xl border border-border bg-surface-2 p-2.5">
          <p className="text-[13px] font-medium text-text">Delete this thread?</p>
          <p className="mt-0.5 text-[12px] text-text-2">Its replies go too. This can&apos;t be undone.</p>
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="h-10 flex-1 rounded-lg border border-border text-[13px] transition-colors duration-150 hover:bg-surface sm:h-9"
            >
              Cancel
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => void api.remove?.(thread.id)}
              className="h-10 flex-1 rounded-lg bg-danger text-[13px] font-semibold text-on-danger transition-opacity duration-150 hover:opacity-90 sm:h-9"
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex items-center gap-1">
          {api.canComment && (
            <button
              type="button"
              onClick={() => setReplying(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-text-2 transition-colors duration-150 hover:bg-surface-2 hover:text-text"
            >
              <IconReturn className="h-3.5 w-3.5" /> Reply
            </button>
          )}
          <div className="flex-1" />
          {api.canResolve && (
            <>
              <button
                type="button"
                onClick={() => void api.resolve?.(thread.id, !thread.resolved)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium transition-colors duration-150 ${
                  thread.resolved ? "text-text-2 hover:bg-surface-2 hover:text-text" : "text-done hover:bg-done-soft"
                }`}
              >
                <IconCheck className="h-3.5 w-3.5" />
                {thread.resolved ? "Reopen" : "Resolve"}
              </button>
              <IconButton label="Delete thread" size="sm" onClick={() => setConfirming(true)} className="hover:text-danger">
                <IconTrash className="h-4 w-4" />
              </IconButton>
            </>
          )}
        </div>
      )}
    </article>
  );
}

function Entry({ comment }: { comment: Comment }) {
  return (
    <div>
      <p className="flex items-baseline gap-1.5 text-[12px]">
        <span className="font-semibold text-text">{comment.authorName}</span>
        {comment.byOwner && (
          <span className="rounded-full bg-surface-2 px-1.5 py-px text-[10px] font-semibold uppercase tracking-[0.06em] text-text-3">
            Author
          </span>
        )}
        <span className="text-text-3">{relTime(comment.createdAt)}</span>
      </p>
      <p className="mt-1 whitespace-pre-wrap break-words text-[14px] leading-[1.5] text-text">{comment.body}</p>
    </div>
  );
}

function ReplyBox({
  name,
  onName,
  onCancel,
  onPost,
}: {
  name: string;
  onName: (n: string) => void;
  onCancel: () => void;
  onPost: (body: string, authorName: string) => Promise<void>;
}) {
  const [body, setBody] = useState("");
  const [who, setWho] = useState(name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (name) ref.current?.focus(); }, [name]);

  const submit = async () => {
    const b = body.trim();
    const w = who.trim();
    if (!b || !w || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (w !== name) onName(w);
      await onPost(b, w);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't send");
      setBusy(false);
    }
  };

  return (
    <div>
      {!name && (
        <input
          value={who}
          onChange={(e) => setWho(e.target.value)}
          placeholder="Your name"
          aria-label="Your name"
          maxLength={60}
          className={`${fieldClass} mb-2`}
        />
      )}
      <textarea
        ref={ref}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={2}
        maxLength={MAX_COMMENT}
        placeholder="Reply…"
        aria-label="Reply"
        className={fieldClass}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); void submit(); }
          if (e.key === "Escape") { e.preventDefault(); onCancel(); }
        }}
      />
      {error && <p role="alert" className="mt-1.5 text-[12px] text-danger">{error}</p>}
      <div className="mt-2 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-10 rounded-xl px-3 text-[13px] font-medium text-text-2 transition-colors duration-150 hover:bg-surface-2 hover:text-text sm:h-9"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={!body.trim() || !who.trim() || busy}
          className="h-10 rounded-xl bg-accent px-4 text-[13px] font-semibold text-on-accent transition-[background-color,opacity] duration-150 hover:bg-accent-hover disabled:opacity-45 sm:h-9"
        >
          {busy ? "Sending…" : "Reply"}
        </button>
      </div>
    </div>
  );
}
