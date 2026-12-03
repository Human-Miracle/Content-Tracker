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
