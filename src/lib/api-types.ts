// API CONTRACT — shared by server routes and client UI. Do not change shapes without telling the orchestrator.
import { z } from "zod";
import { PLATFORM_KEYS, type PlatformKey, type StepKey, type NoteType } from "./platforms";
import { ACCENT_KEYS, type AccentKey } from "./accent";

export type StepState = { key: StepKey; done: boolean; doneAt: string | null };

/** Lightweight note shape for lists/boards (no full content). */
export type NoteSummary = {
  id: string;
  folderId: string | null;
  type: NoteType;
  title: string;
  preview: string;          // first ~140 chars of plain text
  platforms: PlatformKey[];
  steps: StepState[];       // ONLY the steps that apply (see stepsFor), in order
  /** Open (unresolved) comment threads left on this note. */
  comments: number;
  updatedAt: string;
  createdAt: string;
};
export type Note = NoteSummary & { content: string }; // content = Tiptap JSON string ("" if empty)

export type FolderProgress = { total: number; done: number }; // across all applicable steps
export type Folder = {
  id: string;
  name: string;
  emoji: string | null;
  /** null = colour derived from the id. See accentOf(). */
  color: AccentKey | null;
  noteCount: number;
  /** Roll-up per step key across notes in the folder: e.g. { shot: {total:7, done:5}, posted_instagram: {...} } */
  rollup: Record<string, FolderProgress>;
  updatedAt: string;
};

// ---- Request schemas ----
export const createFolderSchema = z.object({ name: z.string().min(1).max(80), emoji: z.string().max(8).nullish(), color: z.enum(ACCENT_KEYS).nullish() });
export const updateFolderSchema = z.object({ name: z.string().min(1).max(80).optional(), emoji: z.string().max(8).nullish(), color: z.enum(ACCENT_KEYS).nullish(), position: z.number().int().optional() });

export const createNoteSchema = z.object({
  folderId: z.string().nullish(),
  type: z.enum(["script", "post"]).default("script"),
  title: z.string().max(200).default(""),
  platforms: z.array(z.enum(PLATFORM_KEYS)).default([]),
});
export const updateNoteSchema = z.object({
  folderId: z.string().nullable().optional(),        // move in/out of a folder
  type: z.enum(["script", "post"]).optional(),
  title: z.string().max(200).optional(),
  content: z.string().optional(),                    // Tiptap JSON string
  plainText: z.string().optional(),                  // client sends text mirror for search/preview
  platforms: z.array(z.enum(PLATFORM_KEYS)).optional(),
  position: z.number().int().optional(),
});
export const setStepSchema = z.object({ stepKey: z.string(), done: z.boolean() });

// ---- Sharing ----
export type ShareKind = "note" | "folder";

/** The id doubles as the URL token, so a Share object is a secret: never put one in a public payload. */
export type Share = {
  id: string;
  kind: ShareKind;
  noteId: string | null;
  folderId: string | null;
  allowComments: boolean;
  viewCount: number;
  lastViewedAt: string | null;
  createdAt: string;
};

export type CommentAnchor = {
  quote: string;
  prefix: string;
  suffix: string;
  from: number;
  to: number;
};

export type Comment = {
  id: string;
  noteId: string;
  parentId: string | null;
  authorName: string;
  /** Written from inside the app by the owner, rather than through a share link. */
  byOwner: boolean;
  body: string;
  anchor: CommentAnchor;
  resolvedAt: string | null;
  createdAt: string;
};

/** A note as a visitor sees it: the writing, and how far it has got. Nothing else. */
export type SharedNote = {
  id: string;
  type: NoteType;
  title: string;
  content: string;
  platforms: PlatformKey[];
  steps: StepState[];
  updatedAt: string;
};

/** What `/s/[token]` renders. Carries no ids a visitor could use anywhere else in the app. */
export type SharePayload = {
  kind: ShareKind;
  allowComments: boolean;
  folder: { name: string; emoji: string | null; color: AccentKey | null } | null;
  /** kind === "note" */
  note: SharedNote | null;
  /** kind === "folder": the notes in it, newest first. */
  notes: NoteSummary[] | null;
};

export const createShareSchema = z.object({
  kind: z.enum(["note", "folder"]),
  id: z.string().min(1),
  allowComments: z.boolean().default(true),
});
export const updateShareSchema = z.object({ allowComments: z.boolean() });

export const MAX_COMMENT = 4000;
export const commentAnchorSchema = z.object({
  quote: z.string().max(600).default(""),
  prefix: z.string().max(200).default(""),
  suffix: z.string().max(200).default(""),
  from: z.number().int().min(0).default(0),
  to: z.number().int().min(0).default(0),
});
export const createCommentSchema = z.object({
  authorName: z.string().trim().min(1).max(60),
  body: z.string().trim().min(1).max(MAX_COMMENT),
  /** A reply inherits its parent's passage, so it sends no anchor. */
  parentId: z.string().nullish(),
  anchor: commentAnchorSchema.optional(),
});
export const updateCommentSchema = z.object({ resolved: z.boolean() });
