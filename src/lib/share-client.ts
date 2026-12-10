"use client";
/**
 * The visitor's data layer. Deliberately separate from client.ts: nothing here may bounce to
 * /login, and nothing here knows a passcode exists. Every call is scoped to the link's token,
 * and the server decides what that token reaches.
 */
import useSWR, { mutate as globalMutate } from "swr";
import type { Comment, CommentAnchor, SharePayload } from "./api-types";

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" } });
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? "This link isn't available");
  return res.json();
}

export const shareKey = (token: string) => `/api/s/${token}`;
export const sharedNoteKey = (token: string, noteId: string) => `/api/s/${token}/n/${noteId}`;
export const sharedCommentsKey = (token: string, noteId: string) => `/api/s/${token}/n/${noteId}/comments`;

export const useSharePayload = (token: string) => useSWR<SharePayload>(shareKey(token), get);
export const useSharedNote = (token: string, noteId: string) => useSWR<SharePayload>(sharedNoteKey(token, noteId), get);

/** Polls while the tab is open so several reviewers see each other's notes appear. */
export const useSharedComments = (token: string, noteId: string | null) =>
  useSWR<Comment[]>(noteId ? sharedCommentsKey(token, noteId) : null, get, {
    refreshInterval: 25_000,
    revalidateOnFocus: true,
  });

export async function postSharedComment(
  token: string,
  noteId: string,
  input: { authorName: string; body: string; parentId?: string | null; anchor?: CommentAnchor },
): Promise<Comment> {
  const res = await fetch(sharedCommentsKey(token, noteId), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? "That didn't send");
  const c: Comment = await res.json();
  await globalMutate(sharedCommentsKey(token, noteId));
  return c;
}

// ---- who is reading ----
const NAME_KEY = "ct-reader-name";

/** Remembered on this device only, and never sent anywhere but with a comment the reader writes. */
export function readerName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setReaderName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name.trim().slice(0, 60));
  } catch {
    // Private mode or blocked storage: the name lasts for this page view.
  }
}
