"use client";
import { useEffect, useState } from "react";
import { mutate } from "swr";
import type { Note } from "@/lib/api-types";
import { refreshAll, saveNote } from "@/lib/client";

export type Field = "title" | "content";
export type Snapshot = { title: string; content: string; plainText: string };
export type SaveStatus = "idle" | "dirty" | "saved" | "error";

const DEBOUNCE = 600;
const RETRY = 4000;
const KEEPALIVE_LIMIT = 60_000; // browsers cap keepalive bodies at 64KB

/**
 * Silent autosave engine (one per note).
 * - Callers only mark fields dirty; the latest values are read at send time, so we never send stale text.
 * - Requests are serialized (one in flight), so the server can never apply an older body after a newer one.
 * - Server responses never flow back into the editor — only `updatedAt`/`preview` are merged into the cache —
 *   so a slow response can't clobber what was typed since.
 */
function createEngine(id: string, setStatus: (s: SaveStatus | ((p: SaveStatus) => SaveStatus)) => void) {
  const key = `/api/notes/${id}`;
  const dirty = new Set<Field>();
  let read: () => Snapshot = () => ({ title: "", content: "", plainText: "" });
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inflight: Promise<void> | null = null;
  let disabled = false;
  let touched = false;

  const clearTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };

  function take() {
    const fields = [...dirty];
    dirty.clear();
    const snap = read();
    const patch: Partial<Snapshot> = {};
    if (fields.includes("title")) patch.title = snap.title;
    if (fields.includes("content")) { patch.content = snap.content; patch.plainText = snap.plainText; }
    return { fields, patch };
  }

  function send(): Promise<void> {
    clearTimer();
    if (disabled) return Promise.resolve();
    if (inflight) return inflight.then(send);
    if (dirty.size === 0) return Promise.resolve();

    const { fields, patch } = take();
    // Keep the cache in step with what we just wrote, so reopening the note is instant and current.
    void mutate<Note>(key, (cur) => (cur ? {
      ...cur,
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.content !== undefined ? { content: patch.content } : {}),
    } : cur), { revalidate: false });

    const p = saveNote(id, patch)
      .then((n) => {
        void mutate<Note>(key, (cur) => (cur ? { ...cur, updatedAt: n.updatedAt, preview: n.preview } : cur), { revalidate: false });
        if (dirty.size === 0) setStatus("saved");
      })
      .catch(() => {
        fields.forEach((f) => dirty.add(f));
        setStatus("error");
        if (!timer) timer = setTimeout(() => void send(), RETRY);
      })
      .finally(() => { inflight = null; });
    inflight = p;
    return p;
  }

  function markDirty(f: Field) {
    if (disabled) return;
    touched = true;
    dirty.add(f);
    setStatus((s) => (s === "error" ? s : "dirty"));
    clearTimer();
    timer = setTimeout(() => void send(), DEBOUNCE);
  }

  /** Fire-and-forget save that survives the page going away. Queued behind any in-flight request. */
  function sendKeepalive() {
    if (disabled || dirty.size === 0) return;
    const go = () => {
      if (disabled || dirty.size === 0) return;
      clearTimer();
      const { fields, patch } = take();
      const body = JSON.stringify(patch);
      if (body.length > KEEPALIVE_LIMIT) { fields.forEach((f) => dirty.add(f)); void send(); return; }
      void fetch(key, { method: "PATCH", body, keepalive: true, headers: { "Content-Type": "application/json" } })
        .then((r) => { if (r.ok) setStatus("saved"); else { fields.forEach((f) => dirty.add(f)); setStatus("error"); } })
        .catch(() => { fields.forEach((f) => dirty.add(f)); setStatus("error"); });
    };
    if (inflight) void inflight.then(go); else go();
  }

  return {
    setReader: (r: () => Snapshot) => { read = r; },
    markDirty,
    flush: send,
    sendKeepalive,
    isTouched: () => touched,
    /** Stop saving (e.g. the note was deleted). */
    disable: () => { disabled = true; dirty.clear(); clearTimer(); },
    /** Leaving the note: flush, then let lists pick up the new title/preview. */
    leave: () => { const t = touched; void send().then(() => { if (t) void refreshAll(); }); },
  };
}

export type AutosaveEngine = ReturnType<typeof createEngine>;

export function useAutosave(id: string) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [engine] = useState(() => createEngine(id, setStatus));

  useEffect(() => {
    const onVis = () => { if (document.visibilityState === "hidden") engine.sendKeepalive(); };
    window.addEventListener("pagehide", engine.sendKeepalive);
    window.addEventListener("beforeunload", engine.sendKeepalive);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", engine.sendKeepalive);
      window.removeEventListener("beforeunload", engine.sendKeepalive);
      document.removeEventListener("visibilitychange", onVis);
      engine.leave();
    };
  }, [engine]);

  return { engine, status };
}
