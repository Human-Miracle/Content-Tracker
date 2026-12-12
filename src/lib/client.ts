"use client";
// Shared client data layer. UI agents: use these hooks, don't hand-roll fetches.
import useSWR, { mutate as globalMutate } from "swr";
import type { Comment, CommentAnchor, Folder, Note, NoteSummary, Share, ShareKind } from "./api-types";
import type { AccentKey } from "./accent";
import type { StepKey } from "./platforms";

async function api<T>(url: string, init?: RequestInit, redirectOn401 = true): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  // Hard navigation on purpose: drops all in-memory data when the session is gone.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (res.status === 401) { if (redirectOn401) window.location.href = "/login"; throw new Error("unauthorized"); }
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? res.statusText);
  return res.json();
}
const fetcher = <T,>(url: string) => api<T>(url);

export const useFolders = () => useSWR<Folder[]>("/api/folders", fetcher);
export const useNotes = (p: { folderId?: string; unfiled?: boolean; q?: string } = {}) => {
  const qs = new URLSearchParams();
  if (p.folderId) qs.set("folderId", p.folderId);
  if (p.unfiled) qs.set("unfiled", "1");
  if (p.q) qs.set("q", p.q);
  return useSWR<NoteSummary[]>(`/api/notes${qs.size ? `?${qs}` : ""}`, fetcher);
};
export const useNote = (id: string) => useSWR<Note>(`/api/notes/${id}`, fetcher);
export const useTracker = () => useSWR<NoteSummary[]>("/api/tracker", fetcher);

/**
 * Everything the shell shows, refetched. Broader than refreshAll on purpose: this is what
 * pull-to-refresh runs, and "refresh" should mean the whole screen, comments and all.
 */
export const refreshEverything = async () => { await globalMutate((k) => typeof k === "string" && k.startsWith("/api/")); };

/** Revalidate every list after a write. */
export const refreshAll = () =>
  globalMutate((k) => typeof k === "string" && (k.startsWith("/api/notes") || k.startsWith("/api/folders") || k === "/api/tracker"));

export const createFolder = async (name: string, emoji?: string) => { const f = await api<Folder>("/api/folders", { method: "POST", body: JSON.stringify({ name, emoji }) }); await refreshAll(); return f; };
export const updateFolder = async (id: string, patch: { name?: string; emoji?: string | null; color?: AccentKey | null }) => { const f = await api<Folder>(`/api/folders/${id}`, { method: "PATCH", body: JSON.stringify(patch) }); await refreshAll(); return f; };
export const deleteFolder = async (id: string) => { await api(`/api/folders/${id}`, { method: "DELETE" }); await refreshAll(); };

export const createNote = async (body: { folderId?: string | null; type?: "script" | "post"; title?: string; platforms?: string[] }) => { const n = await api<Note>("/api/notes", { method: "POST", body: JSON.stringify(body) }); await refreshAll(); return n; };
/** Autosave endpoint. Does NOT refresh lists by default so typing never causes list churn; call refreshAll() on blur/leave. */
export const saveNote = (id: string, patch: Partial<Pick<Note, "folderId" | "type" | "title" | "content" | "platforms">> & { plainText?: string }) =>
  api<Note>(`/api/notes/${id}`, { method: "PATCH", body: JSON.stringify(patch) }, false);
export const deleteNote = async (id: string) => { await api(`/api/notes/${id}`, { method: "DELETE" }); await refreshAll(); };
export const setStep = async (noteId: string, stepKey: StepKey, done: boolean) => { const n = await api<Note>(`/api/notes/${noteId}/steps`, { method: "PUT", body: JSON.stringify({ stepKey, done }) }); await refreshAll(); globalMutate(`/api/notes/${noteId}`, n, false); return n; };

// ---- sharing (owner side) ----

export const useShares = () => useSWR<Share[]>("/api/shares", fetcher);
/** The live link for one note or folder, or undefined while loading / null when not shared. */
export const useShareFor = (kind: ShareKind, id: string | null | undefined) => {
  const { data, isLoading, mutate } = useShares();
  const share = !id ? null : (data?.find((s) => (kind === "note" ? s.noteId : s.folderId) === id) ?? null);
  return { share, isLoading, refresh: mutate };
};

export const startShare = async (kind: ShareKind, id: string) => {
  const s = await api<Share>("/api/shares", { method: "POST", body: JSON.stringify({ kind, id }) });
  await globalMutate("/api/shares");
  return s;
};
export const setShareComments = async (token: string, allowComments: boolean) => {
  const s = await api<Share>(`/api/shares/${token}`, { method: "PATCH", body: JSON.stringify({ allowComments }) });
  await globalMutate("/api/shares");
  return s;
};
export const stopShare = async (token: string) => {
  await api(`/api/shares/${token}`, { method: "DELETE" });
  await globalMutate("/api/shares");
};

/** The owner's thread list for a note: resolved threads included. */
export const useNoteComments = (noteId: string) => useSWR<Comment[]>(`/api/notes/${noteId}/comments`, fetcher, { refreshInterval: 60_000 });

export const addOwnerComment = async (noteId: string, input: { authorName: string; body: string; parentId?: string | null; anchor?: CommentAnchor }) => {
  const c = await api<Comment>(`/api/notes/${noteId}/comments`, { method: "POST", body: JSON.stringify(input) });
  await globalMutate(`/api/notes/${noteId}/comments`);
  return c;
};
export const resolveComment = async (noteId: string, id: string, resolved: boolean) => {
  await api<Comment>(`/api/comments/${id}`, { method: "PATCH", body: JSON.stringify({ resolved }) });
  await globalMutate(`/api/notes/${noteId}/comments`);
};
export const removeComment = async (noteId: string, id: string) => {
  await api(`/api/comments/${id}`, { method: "DELETE" });
  await globalMutate(`/api/notes/${noteId}/comments`);
};
