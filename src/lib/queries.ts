import { nanoid } from "nanoid";
import { and, desc, eq, ilike, inArray, isNull, or, sql, type SQL } from "drizzle-orm";
import { db, folders, notes, noteSteps } from "@/db";
import { stepsFor, type PlatformKey, type StepKey, type NoteType } from "@/lib/platforms";
import type { Folder, Note, NoteSummary, StepState } from "@/lib/api-types";
import { isAccentKey } from "@/lib/accent";

type NoteRow = typeof notes.$inferSelect;
type StepRow = typeof noteSteps.$inferSelect;
type FolderRow = typeof folders.$inferSelect;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

function toSummary(n: NoteRow, steps: StepRow[]): NoteSummary {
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
  const sm = await stepsByNote(rows.map((r) => r.id));
  return rows.map((r) => toSummary(r, sm.get(r.id) ?? []));
}

export async function getNote(id: string): Promise<Note | null> {
  const [n] = await db.select().from(notes).where(eq(notes.id, id));
  if (!n) return null;
  const sm = await stepsByNote([id]);
  return { ...toSummary(n, sm.get(id) ?? []), content: n.content };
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
