import type { Node as PMNode } from "@tiptap/pm/model";
import type { Comment } from "@/lib/api-types";
import { resolveAnchor } from "@/lib/anchor";

export type Thread = {
  /** The root comment's id. Replies hang off it. */
  id: string;
  root: Comment;
  replies: Comment[];
  /** Where it sits in the document as it stands now; null once the words are gone. */
  range: { from: number; to: number } | null;
  resolved: boolean;
};

const byCreated = (a: Comment, b: Comment) => (a.createdAt < b.createdAt ? -1 : 1);

/**
 * Group comments into threads and find each one's passage in the current document.
 *
 * Threads come back in reading order, so the rail scrolls alongside the writing. A thread whose
 * passage has been edited away keeps its place at the end rather than being dropped: the owner
 * deleted the words, not the feedback.
 */
export function buildThreads(doc: PMNode | null, comments: Comment[]): Thread[] {
  const replies = new Map<string, Comment[]>();
  for (const c of comments) {
    if (!c.parentId) continue;
    const list = replies.get(c.parentId);
    if (list) list.push(c);
    else replies.set(c.parentId, [c]);
  }

  const threads = comments
    .filter((c) => !c.parentId)
    .map<Thread>((root) => ({
      id: root.id,
      root,
      replies: (replies.get(root.id) ?? []).sort(byCreated),
      range: doc ? resolveAnchor(doc, root.anchor) : null,
      resolved: !!root.resolvedAt,
    }));

  threads.sort((a, b) => {
    if (a.range && b.range) return a.range.from - b.range.from || byCreated(a.root, b.root);
    if (a.range) return -1;
    if (b.range) return 1;
    return byCreated(b.root, a.root); // orphans last, newest of them first
  });
  return threads;
}

/** Open root threads — what the badge on the comments button counts. */
export function openThreadCount(comments: Comment[] | undefined): number {
  return comments?.filter((c) => !c.parentId && !c.resolvedAt).length ?? 0;
}
