"use client";
/**
 * A note, read by someone who cannot change it.
 *
 * It is the editor with the controls taken away, not a page of exported HTML: a real Tiptap
 * instance renders the document, because the comment layer anchors to its positions and a
 * highlight has to land on the same words the owner highlighted. `editable: false` is the
 * only difference in how the prose is drawn — same `.note-body`, same serif, same measure.
 */
import "@/components/editor/editor.css";
import { useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { CharacterCount } from "@tiptap/extension-character-count";
import type { SharedNote } from "@/lib/api-types";
import { PLATFORMS } from "@/lib/platforms";
import { postSharedComment, useSharedComments } from "@/lib/share-client";
import { CommentSurface, openThreadCount } from "@/components/comments/CommentSurface";
import { CommentHighlights } from "@/components/comments/highlights";
import { Bone } from "@/components/library/Skeletons";
import { ShareBar, ShareFoot, shareAccent, type ShareFolder } from "./chrome";
import { StepTrail } from "./StepTrail";
import { useReaderName } from "./useReaderName";

const WPM = 150; // the same read-aloud pace the editor quotes

function parseContent(raw: string): JSONContent | string {
  if (!raw) return "";
  try {
    return JSON.parse(raw) as JSONContent;
  } catch {
    return raw;
  }
}

export function SharedNoteView({
  token,
  note,
  folder,
  allowComments,
  backHref,
}: {
  token: string;
  note: SharedNote;
  folder: ShareFolder | null;
  allowComments: boolean;
  /** Present when the note sits inside a shared folder. */
  backHref?: string;
}) {
  const [railOpen, setRailOpen] = useState(false);
  const [name, setName] = useReaderName();
  const { data: comments } = useSharedComments(token, note.id);

  const editor = useEditor(
    {
      editable: false,
      immediatelyRender: false,
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3] },
          link: { openOnClick: true, autolink: true, defaultProtocol: "https" },
        }),
        CharacterCount,
        // The wash under a commented passage is drawn by this plugin; without it the surface
        // has nowhere to put its decorations.
        CommentHighlights,
      ],
      content: parseContent(note.content),
      editorProps: {
        attributes: { class: "note-body", "aria-label": "Note body" },
      },
    },
    [note.id, note.content],
  );

  const title = note.title.trim() || "Untitled";
  const platforms = PLATFORMS.filter((p) => note.platforms.includes(p.key));
  const open = openThreadCount(comments);

  return (
    // The rail makes its own room from lg up (it pads the body), so nothing to do here.
    <div className="flex min-h-dvh flex-col bg-bg">
      <ShareBar
        folder={folder}
        accent={shareAccent(folder)}
        measure="note"
        backHref={backHref}
        comments={
          allowComments || open > 0
            ? { count: open, open: railOpen, onToggle: () => setRailOpen((o) => !o) }
            : undefined
        }
      />

      <main className="mx-auto w-full max-w-[744px] flex-1 px-5 pt-9 sm:px-8 sm:pt-14">
        <h1 className="font-serif text-[32px] font-bold leading-[1.12] tracking-[-0.02em] text-[var(--ed-ink)] sm:text-[42px]">
          {title}
        </h1>

        {/* The facts of the piece, kept to one quiet line above the rule. */}
        <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-text-3">
          <span className="font-semibold uppercase tracking-[0.08em] text-text-2">
            {note.type === "script" ? "Script" : "Post"}
          </span>
          {platforms.length > 0 && (
            <>
              <span aria-hidden>·</span>
              <span>{platforms.map((p) => p.label).join(", ")}</span>
            </>
          )}
        </p>

        <StepTrail steps={note.steps} className="mt-4" />

        <span aria-hidden className="mt-7 block h-px w-full border-t border-dashed border-border" />

        <div className="mt-7 pb-[18vh] font-serif text-[18.5px] leading-[1.8] sm:mt-8 sm:text-[19.5px]">
          {editor ? <EditorContent editor={editor} /> : <BodySkeleton />}
        </div>
      </main>

      {editor && <Stats editor={editor} type={note.type} />}
      <ShareFoot className="pt-2" />

      <CommentSurface
        editor={editor}
        api={{
          comments: comments ?? [],
          canComment: allowComments,
          canResolve: false,
          create: async (input) => {
            await postSharedComment(token, note.id, input);
          },
        }}
        name={name}
        onName={setName}
        open={railOpen}
        onOpenChange={setRailOpen}
      />
    </div>
  );
}

/** Length, in the two units a creator cares about. Mirrors the editor's own footer. */
function Stats({ editor, type }: { editor: Editor; type: SharedNote["type"] }) {
  const { words, chars } = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      words: e.storage.characterCount.words(),
      chars: e.storage.characterCount.characters(),
    }),
  });
  const secs = Math.round((words / WPM) * 60);
  const read = secs < 60 ? `${secs}s` : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

  return (
    <footer className="pointer-events-none sticky bottom-0 z-20 bg-gradient-to-t from-bg via-bg/90 to-transparent pb-2 pt-7">
      <p className="mx-auto flex h-5 max-w-[744px] items-baseline justify-between px-5 text-[12px] tabular-nums text-text-3 sm:px-8">
        <span>
          {words.toLocaleString()} {words === 1 ? "word" : "words"}
        </span>
        {type === "script" ? (
          <span title={`At ~${WPM} words per minute`}>~{read} read aloud</span>
        ) : (
          <span>
            {chars.toLocaleString()} {chars === 1 ? "character" : "characters"}
          </span>
        )}
      </p>
    </footer>
  );
}

function BodySkeleton() {
  return (
    <div className="space-y-3 pt-1.5" aria-hidden>
      <Bone className="h-4 w-full" />
      <Bone className="h-4 w-11/12" />
      <Bone className="h-4 w-4/6" />
    </div>
  );
}

/** Same geometry as the real thing, so nothing jumps when the note lands. */
export function SharedNoteSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg" aria-busy="true" aria-label="Loading">
      <div className="h-[calc(56px+var(--safe-t))] border-b border-border" />
      <div className="mx-auto w-full max-w-[744px] flex-1 px-5 pt-9 sm:px-8 sm:pt-14">
        <Bone className="h-9 w-3/4 sm:h-11" />
        <Bone className="mt-5 h-3 w-40" />
        <Bone className="mt-5 h-7 w-56 rounded-full" />
        <div className="mt-10 space-y-3">
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-11/12" />
          <Bone className="h-4 w-10/12" />
          <Bone className="h-4 w-4/6" />
        </div>
      </div>
    </div>
  );
}
