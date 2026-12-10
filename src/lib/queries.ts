import { nanoid } from "nanoid";
import { and, desc, eq, ilike, inArray, isNull, or, sql, type SQL } from "drizzle-orm";
import { comments, db, folders, notes, noteSteps, shares } from "@/db";
import { stepsFor, type PlatformKey, type StepKey, type NoteType } from "@/lib/platforms";
import type { Comment, Folder, Note, NoteSummary, Share, SharePayload, ShareKind, StepState } from "@/lib/api-types";
import { accentOf, isAccentKey } from "@/lib/accent";

type NoteRow = typeof notes.$inferSelect;
type StepRow = typeof noteSteps.$inferSelect;
type FolderRow = typeof folders.$inferSelect;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

function toSummary(n: NoteRow, steps: StepRow[], commentCount = 0): NoteSummary {
  const byKey = new Map(steps.map((s) => [s.stepKey, s]));
  const stepStates: StepState[] = stepsFor(n.type, n.platforms as PlatformKey[]).map((key) => {
    const r = byKey.get(key);
    return { key, done: r?.done ?? false, doneAt: iso(r?.doneAt ?? null) };
  });
  return {
    id: n.id,
    folderId: n.folderId,
    type: n.type,
    title: n.title,
    preview: n.plainText.replace(/\s+/g, " ").trim().slice(0, 140),
    platforms: n.platforms as PlatformKey[],
    steps: stepStates,
    comments: commentCount,
    updatedAt: n.updatedAt.toISOString(),
    createdAt: n.createdAt.toISOString(),
  };
}

async function stepsByNote(ids: string[]) {
  const map = new Map<string, StepRow[]>();
  if (!ids.length) return map;
  const rows = await db.select().from(noteSteps).where(inArray(noteSteps.noteId, ids));
  for (const r of rows) {
    const a = map.get(r.noteId);
    if (a) a.push(r);
    else map.set(r.noteId, [r]);
  }
  return map;
}

export async function listNotes(opts: { folderId?: string | null; unfiled?: boolean; q?: string } = {}): Promise<NoteSummary[]> {
  const conds: SQL[] = [];
  if (opts.folderId) conds.push(eq(notes.folderId, opts.folderId));
  else if (opts.unfiled) conds.push(isNull(notes.folderId));
  const q = opts.q?.trim();
  if (q) {
    const pat = `%${q.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
    conds.push(or(ilike(notes.title, pat), ilike(notes.plainText, pat))!);
  }
  const rows = await db.select().from(notes).where(conds.length ? and(...conds) : undefined).orderBy(desc(notes.updatedAt));
  const ids = rows.map((r) => r.id);
  const [sm, cc] = await Promise.all([stepsByNote(ids), openCommentCounts(ids)]);
  return rows.map((r) => toSummary(r, sm.get(r.id) ?? [], cc[r.id] ?? 0));
}

export async function getNote(id: string): Promise<Note | null> {
  const [n] = await db.select().from(notes).where(eq(notes.id, id));
  if (!n) return null;
  const [sm, cc] = await Promise.all([stepsByNote([id]), openCommentCounts([id])]);
  return { ...toSummary(n, sm.get(id) ?? [], cc[id] ?? 0), content: n.content };
}

async function ensureSteps(noteId: string, type: NoteType, platforms: PlatformKey[]) {
  const keys = stepsFor(type, platforms);
  if (!keys.length) return;
  await db.insert(noteSteps).values(keys.map((stepKey) => ({ noteId, stepKey }))).onConflictDoNothing();
}

export async function createNote(input: { folderId?: string | null; type: NoteType; title: string; platforms: PlatformKey[] }): Promise<Note> {
  const id = nanoid();
  const platforms = [...new Set(input.platforms)];
  await db.insert(notes).values({ id, folderId: input.folderId ?? null, type: input.type, title: input.title, platforms });
  await ensureSteps(id, input.type, platforms);
  return (await getNote(id))!;
}

export async function folderExists(id: string) {
  const [f] = await db.select({ id: folders.id }).from(folders).where(eq(folders.id, id));
  return !!f;
}

export type NotePatch = {
  folderId?: string | null;
  type?: NoteType;
  title?: string;
  content?: string;
  plainText?: string;
  platforms?: PlatformKey[];
  position?: number;
};

/** Returns null if note not found. Cheap single UPDATE; steps touched only if type/platforms provided. */
export async function updateNote(id: string, p: NotePatch): Promise<Note | null> {
  const set: Partial<typeof notes.$inferInsert> = { updatedAt: new Date() };
  if (p.folderId !== undefined) set.folderId = p.folderId;
  if (p.type !== undefined) set.type = p.type;
  if (p.title !== undefined) set.title = p.title;
  if (p.content !== undefined) set.content = p.content;
  if (p.plainText !== undefined) set.plainText = p.plainText;
  if (p.platforms !== undefined) set.platforms = [...new Set(p.platforms)];
  if (p.position !== undefined) set.position = p.position;
  const [n] = await db.update(notes).set(set).where(eq(notes.id, id)).returning();
  if (!n) return null;
  if (p.type !== undefined || p.platforms !== undefined) await ensureSteps(id, n.type, n.platforms as PlatformKey[]);
  const sm = await stepsByNote([id]);
  return { ...toSummary(n, sm.get(id) ?? []), content: n.content };
}

export async function deleteNote(id: string) {
  const r = await db.delete(notes).where(eq(notes.id, id)).returning({ id: notes.id });
  return r.length > 0;
}

/** null = note not found; "invalid" = step doesn't apply. */
export async function setStep(id: string, stepKey: StepKey, done: boolean): Promise<Note | null | "invalid"> {
  const [n] = await db.select().from(notes).where(eq(notes.id, id));
  if (!n) return null;
  if (!stepsFor(n.type, n.platforms as PlatformKey[]).includes(stepKey)) return "invalid";
  const doneAt = done ? new Date() : null;
  await db
    .insert(noteSteps)
    .values({ noteId: id, stepKey, done, doneAt })
    .onConflictDoUpdate({ target: [noteSteps.noteId, noteSteps.stepKey], set: { done, doneAt } });
  await db.update(notes).set({ updatedAt: new Date() }).where(eq(notes.id, id));
  return getNote(id);
}

// ---- folders ----
async function buildFolders(rows: FolderRow[]): Promise<Folder[]> {
  if (!rows.length) return [];
  const ns = await db.select().from(notes).where(inArray(notes.folderId, rows.map((r) => r.id)));
  const sm = await stepsByNote(ns.map((n) => n.id));
  const agg = new Map<string, { count: number; rollup: Record<string, { total: number; done: number }> }>();
  for (const r of rows) agg.set(r.id, { count: 0, rollup: {} });
  for (const n of ns) {
    const a = agg.get(n.folderId!)!;
    a.count++;
    for (const s of toSummary(n, sm.get(n.id) ?? []).steps) {
      const e = (a.rollup[s.key] ??= { total: 0, done: 0 });
      e.total++;
      if (s.done) e.done++;
    }
  }
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    emoji: r.emoji,
    color: isAccentKey(r.color) ? r.color : null,
    noteCount: agg.get(r.id)!.count,
    rollup: agg.get(r.id)!.rollup,
    updatedAt: r.updatedAt.toISOString(),
  }));
}

export async function listFolders() {
  return buildFolders(await db.select().from(folders).orderBy(folders.position, folders.createdAt));
}

export async function getFolder(id: string): Promise<Folder | null> {
  const [f] = await db.select().from(folders).where(eq(folders.id, id));
  return f ? (await buildFolders([f]))[0] : null;
}

export async function createFolder(input: { name: string; emoji?: string | null; color?: string | null }): Promise<Folder> {
  const id = nanoid();
  const [{ max }] = await db.select({ max: sql<number | null>`max(${folders.position})` }).from(folders);
  await db.insert(folders).values({ id, name: input.name, emoji: input.emoji ?? null, color: input.color ?? null, position: (max ?? -1) + 1 });
  return (await getFolder(id))!;
}

export async function updateFolder(id: string, p: { name?: string; emoji?: string | null; color?: string | null; position?: number }): Promise<Folder | null> {
  const set: Partial<typeof folders.$inferInsert> = { updatedAt: new Date() };
  if (p.name !== undefined) set.name = p.name;
  if (p.emoji !== undefined) set.emoji = p.emoji;
  if (p.color !== undefined) set.color = p.color;
  if (p.position !== undefined) set.position = p.position;
  const r = await db.update(folders).set(set).where(eq(folders.id, id)).returning({ id: folders.id });
  return r.length ? getFolder(id) : null;
}

export async function deleteFolder(id: string) {
  const r = await db.delete(folders).where(eq(folders.id, id)).returning({ id: folders.id });
  return r.length > 0;
}

// ---- sharing ----

type ShareRow = typeof shares.$inferSelect;
type CommentRow = typeof comments.$inferSelect;

/** 24 characters of nanoid alphabet ≈ 143 bits. Not guessable, and short enough to paste. */
const TOKEN_LENGTH = 24;

const toShare = (r: ShareRow): Share => ({
  id: r.id,
  kind: r.kind,
  noteId: r.noteId,
  folderId: r.folderId,
  allowComments: r.allowComments,
  viewCount: r.viewCount,
  lastViewedAt: iso(r.lastViewedAt),
  createdAt: r.createdAt.toISOString(),
});

const subject = (kind: ShareKind, id: string) =>
  kind === "note" ? eq(shares.noteId, id) : eq(shares.folderId, id);

export async function listShares(): Promise<Share[]> {
  return (await db.select().from(shares)).map(toShare);
}

export async function getShareFor(kind: ShareKind, id: string): Promise<Share | null> {
  const [r] = await db.select().from(shares).where(subject(kind, id));
  return r ? toShare(r) : null;
}

/** Idempotent: a subject already shared keeps its link rather than silently invalidating it. */
export async function createShare(kind: ShareKind, id: string, allowComments: boolean): Promise<Share | null> {
  const existing = await getShareFor(kind, id);
  if (existing) return existing;
  const ok = kind === "note" ? !!(await getNote(id)) : await folderExists(id);
  if (!ok) return null;
  const [r] = await db
    .insert(shares)
    .values({
      id: nanoid(TOKEN_LENGTH),
      kind,
      noteId: kind === "note" ? id : null,
      folderId: kind === "folder" ? id : null,
      allowComments,
    })
    .returning();
  return toShare(r);
}

export async function setShareComments(token: string, allowComments: boolean): Promise<Share | null> {
  const [r] = await db.update(shares).set({ allowComments }).where(eq(shares.id, token)).returning();
  return r ? toShare(r) : null;
}

/** Stop sharing. Every link minted for this subject dies; the comments left on it do not. */
export async function deleteShareFor(kind: ShareKind, id: string): Promise<boolean> {
  const r = await db.delete(shares).where(subject(kind, id)).returning({ id: shares.id });
  return r.length > 0;
}

export async function getShareByToken(token: string): Promise<Share | null> {
  const [r] = await db.select().from(shares).where(eq(shares.id, token));
  return r ? toShare(r) : null;
}

/**
 * A folder as a visitor sees it. The colour is resolved here because `accentOf` derives an
 * auto colour from the folder's id, and a visitor is never given one — left as null it would
 * show them a different colour from the owner's.
 */
const sharedFolder = (f: Folder) => ({ name: f.name, emoji: f.emoji, color: accentOf(f) });

const sharedNote = (n: Note) => ({
  id: n.id,
  type: n.type,
  title: n.title,
  content: n.content,
  platforms: n.platforms,
  steps: n.steps,
  updatedAt: n.updatedAt,
});

/** Builds what a visitor sees, and records the visit. Returns null for an unknown token. */
export async function loadShare(token: string): Promise<SharePayload | null> {
  const share = await getShareByToken(token);
  if (!share) return null;

  if (share.kind === "note" && share.noteId) {
    const n = await getNote(share.noteId);
    if (!n) return null;
    const f = n.folderId ? await getFolder(n.folderId) : null;
    return {
      kind: "note",
      allowComments: share.allowComments,
      folder: f ? sharedFolder(f) : null,
      note: sharedNote(n),
      notes: null,
    };
  }

  if (share.kind === "folder" && share.folderId) {
    const f = await getFolder(share.folderId);
    if (!f) return null;
    return {
      kind: "folder",
      allowComments: share.allowComments,
      folder: sharedFolder(f),
      note: null,
      notes: await listNotes({ folderId: f.id }),
    };
  }
  return null;
}

/** One note inside a shared folder. Null unless the note really belongs to that folder. */
export async function loadSharedNote(share: Share, noteId: string): Promise<SharePayload | null> {
  const n = await getNote(noteId);
  if (!n) return null;
  const allowed = share.kind === "note" ? share.noteId === noteId : n.folderId === share.folderId;
  if (!allowed) return null;
  const f = n.folderId ? await getFolder(n.folderId) : null;
  return {
    kind: "note",
    allowComments: share.allowComments,
    folder: f ? sharedFolder(f) : null,
    note: sharedNote(n),
    notes: null,
  };
}

export async function recordShareView(token: string) {
  await db
    .update(shares)
    .set({ viewCount: sql`${shares.viewCount} + 1`, lastViewedAt: new Date() })
    .where(eq(shares.id, token));
}

// ---- comments ----
const toComment = (r: CommentRow): Comment => ({
  id: r.id,
  noteId: r.noteId,
  parentId: r.parentId,
  authorName: r.authorName,
  byOwner: r.byOwner,
  body: r.body,
  anchor: { quote: r.quote, prefix: r.prefix, suffix: r.suffix, from: r.fromPos, to: r.toPos },
  resolvedAt: iso(r.resolvedAt),
  createdAt: r.createdAt.toISOString(),
});

/**
 * Oldest first, so a thread reads top to bottom.
 * Visitors never see resolved threads — once the owner has acted on a note, it is done with.
 */
export async function listComments(noteId: string, includeResolved: boolean): Promise<Comment[]> {
  const where = includeResolved
    ? eq(comments.noteId, noteId)
    : and(eq(comments.noteId, noteId), isNull(comments.resolvedAt))!;
  const rows = await db.select().from(comments).where(where).orderBy(comments.createdAt);
  return rows.map(toComment);
}

/** Counts per note, for the library and the folder roll-up. Open threads only. */
export async function openCommentCounts(noteIds: string[]): Promise<Record<string, number>> {
  if (!noteIds.length) return {};
  const rows = await db
    .select({ noteId: comments.noteId, n: sql<number>`count(*)::int` })
    .from(comments)
    .where(and(inArray(comments.noteId, noteIds), isNull(comments.resolvedAt), isNull(comments.parentId)))
    .groupBy(comments.noteId);
  return Object.fromEntries(rows.map((r) => [r.noteId, r.n]));
}

export async function createComment(input: {
  noteId: string;
  shareId: string | null;
  parentId?: string | null;
  authorName: string;
  byOwner: boolean;
  body: string;
  anchor?: { quote: string; prefix: string; suffix: string; from: number; to: number };
}): Promise<Comment | null> {
  // A reply hangs off a root comment on the same note, and borrows its passage.
  let anchor = input.anchor ?? { quote: "", prefix: "", suffix: "", from: 0, to: 0 };
  let parentId: string | null = null;
  if (input.parentId) {
    const [p] = await db.select().from(comments).where(eq(comments.id, input.parentId));
    if (!p || p.noteId !== input.noteId) return null;
    parentId = p.parentId ?? p.id; // never nest deeper than one level
    anchor = { quote: p.quote, prefix: p.prefix, suffix: p.suffix, from: p.fromPos, to: p.toPos };
  }
  const [r] = await db
    .insert(comments)
    .values({
      id: nanoid(),
      noteId: input.noteId,
      shareId: input.shareId,
      parentId,
      authorName: input.authorName,
      byOwner: input.byOwner,
      body: input.body,
      quote: anchor.quote,
      prefix: anchor.prefix,
      suffix: anchor.suffix,
      fromPos: anchor.from,
      toPos: anchor.to,
    })
    .returning();
  return toComment(r);
}

/** Resolving a root comment resolves its replies with it. */
export async function setCommentResolved(id: string, resolved: boolean): Promise<Comment | null> {
  const [c] = await db.select().from(comments).where(eq(comments.id, id));
  if (!c) return null;
  const rootId = c.parentId ?? c.id;
  const resolvedAt = resolved ? new Date() : null;
  await db
    .update(comments)
    .set({ resolvedAt })
    .where(or(eq(comments.id, rootId), eq(comments.parentId, rootId)));
  const [updated] = await db.select().from(comments).where(eq(comments.id, id));
  return updated ? toComment(updated) : null;
}

/** Deleting a root comment takes its replies with it. */
export async function deleteComment(id: string): Promise<boolean> {
  const [c] = await db.select().from(comments).where(eq(comments.id, id));
  if (!c) return false;
  const rootId = c.parentId ?? c.id;
  const r = await db
    .delete(comments)
    .where(c.parentId ? eq(comments.id, id) : or(eq(comments.id, rootId), eq(comments.parentId, rootId)))
    .returning({ id: comments.id });
  return r.length > 0;
}
