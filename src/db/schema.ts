import { pgTable, text, timestamp, boolean, integer, primaryKey, index } from "drizzle-orm/pg-core";

export const folders = pgTable("folders", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  emoji: text("emoji"),
  // Accent key from lib/accent.ts; null means "derive one from the id".
  color: text("color"),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notes = pgTable(
  "notes",
  {
    id: text("id").primaryKey(),
    // null => lives outside any folder. Deleting a folder deletes its notes (API confirms in UI).
    folderId: text("folder_id").references(() => folders.id, { onDelete: "cascade" }),
    type: text("type").$type<"script" | "post">().notNull().default("script"),
    title: text("title").notNull().default(""),
    // Tiptap JSON document, stringified. Plain text mirror kept for search + previews.
    content: text("content").notNull().default(""),
    plainText: text("plain_text").notNull().default(""),
    // Target platforms for publishing steps, e.g. ["instagram","tiktok"]
    platforms: text("platforms").array().notNull().default([]),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notes_folder_idx").on(t.folderId), index("notes_updated_idx").on(t.updatedAt)],
);

export const noteSteps = pgTable(
  "note_steps",
  {
    noteId: text("note_id").notNull().references(() => notes.id, { onDelete: "cascade" }),
    stepKey: text("step_key").notNull(), // see StepKey in lib/platforms.ts
    done: boolean("done").notNull().default(false),
    doneAt: timestamp("done_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.noteId, t.stepKey] })],
);
