import { pgTable, text, timestamp, boolean, integer, primaryKey, index, uniqueIndex } from "drizzle-orm/pg-core";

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

/**
 * A read-only link onto one note or one folder. The row id *is* the URL token, so it is a
 * long random string and "stop sharing" deletes the row: every link minted for it dies at
 * once, and turning sharing back on mints a fresh one. At most one live share per subject.
 */
export const shares = pgTable(
  "shares",
  {
    id: text("id").primaryKey(),
    kind: text("kind").$type<"note" | "folder">().notNull(),
    noteId: text("note_id").references(() => notes.id, { onDelete: "cascade" }),
    folderId: text("folder_id").references(() => folders.id, { onDelete: "cascade" }),
    allowComments: boolean("allow_comments").notNull().default(true),
    viewCount: integer("view_count").notNull().default(0),
    lastViewedAt: timestamp("last_viewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("shares_note_uniq").on(t.noteId),
    uniqueIndex("shares_folder_uniq").on(t.folderId),
  ],
);

/**
 * A note left against a passage of a note. The passage is stored as a text quote with its
 * surrounding context (see lib/anchor.ts) rather than as raw positions, so a comment keeps
 * pointing at the right words after the note is edited.
 *
 * shareId is set to null when a share is revoked: the feedback outlives the link.
 * parentId gives one level of replies — a reply inherits its parent's passage.
 */
export const comments = pgTable(
  "comments",
  {
    id: text("id").primaryKey(),
    noteId: text("note_id").notNull().references(() => notes.id, { onDelete: "cascade" }),
    shareId: text("share_id").references(() => shares.id, { onDelete: "set null" }),
    parentId: text("parent_id"),
    authorName: text("author_name").notNull(),
    /** True when written by the note's owner from inside the app, not through a share link. */
    byOwner: boolean("by_owner").notNull().default(false),
    body: text("body").notNull(),
    quote: text("quote").notNull().default(""),
    prefix: text("prefix").notNull().default(""),
    suffix: text("suffix").notNull().default(""),
    fromPos: integer("from_pos").notNull().default(0),
    toPos: integer("to_pos").notNull().default(0),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("comments_note_idx").on(t.noteId), index("comments_parent_idx").on(t.parentId)],
);
