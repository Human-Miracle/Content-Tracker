"use client";
import "./editor.css";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { CharacterCount } from "@tiptap/extension-character-count";
import type { CommentAnchor, Note } from "@/lib/api-types";
import { addOwnerComment, deleteNote, removeComment, resolveComment, useNote, useNoteComments } from "@/lib/client";
import { readerName, setReaderName } from "@/lib/share-client";
import { CommentSurface, openThreadCount, type CommentsApi } from "@/components/comments/CommentSurface";
import { CommentHighlights } from "@/components/comments/highlights";
import { makeAnchor } from "@/lib/anchor";
import { TrackerPanel } from "@/components/tracker/TrackerPanel";
import { EmptyState } from "@/components/library/EmptyState";
import { Bone } from "@/components/library/Skeletons";
import { IconComment, IconNote } from "@/components/shell/icons";
import { BubbleBar } from "./BubbleBar";
import { NoteHeader } from "./NoteHeader";
import { useAutosave } from "./useAutosave";

const WPM = 150; // comfortable read-aloud pace for video scripts

function parseContent(raw: string): JSONContent | string {
  if (!raw) return "";
  try { return JSON.parse(raw) as JSONContent; } catch { return raw; }
}

export function NoteScreen() {
  const { id } = useParams<{ id: string }>();
  const { data: note, error } = useNote(id);

  if (error && !note) {
    return (
      <div className="mx-auto w-full max-w-[744px] px-5 pt-[calc(var(--safe-t)+64px)]">
        <EmptyState
          icon={<IconNote />}
          title="This note isn't here"
          body="It may have been deleted, or the link is wrong."
          action={<Link href="/" className="text-sm font-medium text-signal">Back to Library</Link>}
        />
      </div>
    );
  }
  if (!note) return <NoteScreenSkeleton />;
  // Keyed so switching notes gets a fresh editor + autosave instance.
  return <NoteEditor key={note.id} note={note} />;
}

function NoteEditor({ note }: { note: Note }) {
  const router = useRouter();
  const [title, setTitle] = useState(note.title);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [railOpen, setRailOpen] = useState(false);
  const [pendingAnchor, setPendingAnchor] = useState<CommentAnchor | null>(null);
  const [myName, setMyName] = useState("");
  const { data: comments } = useNoteComments(note.id);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const titleValue = useRef(note.title);
  const editorRef = useRef<Editor | null>(null);
  const initialUpdatedAt = useRef(note.updatedAt);

  const { engine, status } = useAutosave(note.id);
  useEffect(() => {
    engine.setReader(() => {
      const ed = editorRef.current;
      return {
        title: titleValue.current,
        content: ed ? (ed.isEmpty ? "" : JSON.stringify(ed.getJSON())) : note.content,
        plainText: ed ? ed.getText({ blockSeparator: "\n" }) : "",
      };
    });
  }, [engine, note.content]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Placeholder.configure({
        placeholder: note.type === "script" ? "Open with the line that makes them stay…" : "What do you want to say?",
      }),
      CharacterCount,
      CommentHighlights,
    ],
    content: parseContent(note.content),
    editorProps: {
      attributes: {
        class: "note-body",
        "aria-label": "Note body",
        "aria-multiline": "true",
        role: "textbox",
        spellcheck: "true",
        autocapitalize: "sentences",
      },
      // Keep the caret clear of the sticky header, footer and on-screen keyboard.
      scrollThreshold: { top: 80, bottom: 140, left: 0, right: 0 },
      scrollMargin: { top: 80, bottom: 140, left: 0, right: 0 },
      handleKeyDown: (view, e) => {
        // Arrow up from the very start of the body returns to the title.
        if (e.key === "ArrowUp" && view.state.selection.empty && view.state.selection.from <= 1) {
          titleRef.current?.focus();
          return true;
        }
        return false;
      },
    },
    onUpdate: () => engine.markDirty("content"),
    onBlur: () => void engine.flush(),
  });
  useEffect(() => { editorRef.current = editor; }, [editor]);

  // If a newer version arrives (another device) before anything was typed here, show it.
  useEffect(() => {
    if (!editor || engine.isTouched()) return;
    if (note.updatedAt > initialUpdatedAt.current) {
      initialUpdatedAt.current = note.updatedAt;
      const current = editor.isEmpty ? "" : JSON.stringify(editor.getJSON());
      if (current !== note.content) editor.commands.setContent(parseContent(note.content), { emitUpdate: false });
      if (titleValue.current !== note.title) { titleValue.current = note.title; setTitle(note.title); }
    }
  }, [editor, engine, note.updatedAt, note.content, note.title]);

  // Stable identity: CommentSurface re-anchors every thread whenever this object changes.
  const commentsApi = useMemo(
    () => ({
      comments: comments ?? [],
      canComment: true,
      canResolve: true,
      create: async (input: Parameters<CommentsApi["create"]>[0]) => { await addOwnerComment(note.id, input); },
      resolve: async (id: string, resolved: boolean) => { await resolveComment(note.id, id, resolved); },
      remove: async (id: string) => { await removeComment(note.id, id); },
    }),
    [comments, note.id],
  );

  // One name per device, shared with the reader side: the owner is a reviewer of their own work.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMyName(readerName()), []);

  // Grow the title to fit (field-sizing isn't everywhere yet).
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  // Brand-new notes start in the title; existing ones don't steal focus.
  useEffect(() => {
    if (!note.title && !note.content) titleRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onDelete = async () => {
    engine.disable();
    router.replace(note.folderId ? `/folders/${note.folderId}` : "/");
    await deleteNote(note.id);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <NoteHeader note={note} status={status} detailsOpen={detailsOpen} setDetailsOpen={setDetailsOpen} onDelete={onDelete} />

      <div className="mx-auto w-full max-w-[744px] flex-1 px-5 sm:px-8">
        {/* The visible title is an editable field, so the page's heading is announced here. */}
        <h1 className="sr-only">{title.trim() || "Untitled note"}</h1>

        {/* Reserved height: the panel's collapsed header is fixed, so nothing below it moves. */}
        <div className="min-h-12 pt-1 sm:pt-3">
          <TrackerPanel note={note} onPickPlatforms={() => { window.scrollTo({ top: 0 }); setDetailsOpen(true); }} />
        </div>

        <textarea
          ref={titleRef}
          value={title}
          rows={1}
          onChange={(e) => {
            const v = e.target.value.replace(/\n/g, " ");
            titleValue.current = v;
            setTitle(v);
            engine.markDirty("title");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || (e.key === "ArrowDown" && e.currentTarget.selectionStart === title.length)) {
              e.preventDefault();
              if (!editor) return;
              // Focus synchronously so the very next keystroke lands in the body, not the title.
              editor.view.focus();
              editor.commands.setTextSelection(1);
            }
          }}
          onBlur={() => void engine.flush()}
          placeholder="Untitled"
          aria-label="Title"
          maxLength={200}
          enterKeyHint="next"
          className="note-title mt-8 block w-full bg-transparent font-serif text-[32px] font-bold leading-[1.12] tracking-[-0.02em] text-[var(--ed-ink)] outline-none sm:mt-10 sm:text-[42px]"
        />

        <div
          className="mt-5 cursor-text pb-[50dvh] font-serif text-[18.5px] leading-[1.8] sm:mt-6 sm:text-[19.5px]"
          onClick={(e) => {
            // Clicking the empty space below the text focuses the end of the doc.
            if (e.target === e.currentTarget) editor?.commands.focus("end");
          }}
        >
          {editor ? <EditorContent editor={editor} /> : <BodySkeleton />}
          {editor && (
            <BubbleBar
              editor={editor}
              onComment={() => {
                const { from, to } = editor.state.selection;
                if (from < to) setPendingAnchor(makeAnchor(editor.state.doc, from, to));
              }}
            />
          )}
        </div>
      </div>

      {editor && <Stats editor={editor} type={note.type} />}

      {/* Only once there is something to read: an empty page should stay an empty page. */}
      {editor && (comments?.length ?? 0) > 0 && !railOpen && (
        <button
          type="button"
          onClick={() => setRailOpen(true)}
          aria-label={`Comments (${openThreadCount(comments)} open)`}
          className="fixed bottom-[calc(var(--safe-b)+46px)] right-4 z-30 flex h-12 items-center gap-2 rounded-full border border-border bg-surface pl-3.5 pr-4 text-[13px] font-semibold text-text shadow-[var(--shadow-lg)] transition-colors duration-150 hover:bg-surface-2 sm:right-6"
        >
          <IconComment className="h-[18px] w-[18px] text-signal" />
          {openThreadCount(comments)}
        </button>
      )}

      {editor && (
        <CommentSurface
          editor={editor}
          api={commentsApi}
          name={myName}
          onName={(n) => { setReaderName(n); setMyName(n); }}
          open={railOpen}
          onOpenChange={setRailOpen}
          bubble={false}
          pendingAnchor={pendingAnchor}
          onPendingAnchor={setPendingAnchor}
        />
      )}
    </div>
  );
}

function Stats({ editor, type }: { editor: Editor; type: Note["type"] }) {
  const { words, chars } = useEditorState({
    editor,
    selector: ({ editor: e }) => ({ words: e.storage.characterCount.words(), chars: e.storage.characterCount.characters() }),
  });
  const secs = Math.round((words / WPM) * 60);
  const read = secs < 60 ? `${secs}s` : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  // Left figure grows rightwards, right figure grows leftwards: neither nudges the other as you type.
  return (
    <footer className="pointer-events-none sticky bottom-0 z-20 bg-gradient-to-t from-bg via-bg/90 to-transparent pb-[calc(var(--safe-b)+8px)] pt-7">
      <p className="mx-auto flex h-5 max-w-[744px] items-baseline justify-between px-5 text-[12px] tabular-nums text-text-3 sm:px-8">
        <span>{words.toLocaleString()} {words === 1 ? "word" : "words"}</span>
        {type === "script" ? (
          <span title={`At ~${WPM} words per minute`}>~{read} read aloud</span>
        ) : (
          <span>{chars.toLocaleString()} {chars === 1 ? "character" : "characters"}</span>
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

export function NoteScreenSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col" aria-busy="true" aria-label="Loading note">
      <div className="h-[calc(56px+var(--safe-t))] md:h-[calc(76px+var(--safe-t))]" />
      <div className="mx-auto w-full max-w-[744px] px-5 sm:px-8">
        <div className="min-h-12 pt-1 sm:pt-3"><Bone className="h-12 w-full rounded-2xl" /></div>
        <Bone className="mt-8 h-9 w-2/3 sm:mt-10 sm:h-11" />
        <div className="mt-6"><BodySkeleton /></div>
      </div>
    </div>
  );
}
