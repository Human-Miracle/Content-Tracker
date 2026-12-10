"use client";
import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { useSyncExternalStore } from "react";

const coarseQuery = "(pointer: coarse)";
const subscribeCoarse = (cb: () => void) => {
  const m = window.matchMedia(coarseQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useCoarse = () => useSyncExternalStore(subscribeCoarse, () => window.matchMedia(coarseQuery).matches, () => false);

/**
 * Selection-only formatting. On touch the OS callout and selection handles sit above and
 * below the text, so we keep clear of both: below the selection with room for the handle.
 * Buttons are 44px on touch; the bar wraps to two rows rather than overflow a 320px screen.
 */
export function BubbleBar({ editor, onComment }: { editor: Editor; onComment?: () => void }) {
  const coarse = useCoarse();
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
    }),
  });

  const btn = (active: boolean) =>
    `flex h-9 min-w-9 items-center justify-center rounded-[10px] px-2 text-[13px] transition-[background-color,color,transform] duration-150 ease-[var(--ease)] active:scale-95 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:min-w-11 ${
      active ? "bg-text text-bg" : "text-text-2 hover:bg-surface-2 hover:text-text"
    }`;
  const chain = () => editor.chain().focus();
  // Keep the selection (and the keyboard) alive when a button is pressed.
  const keep = (e: React.MouseEvent) => e.preventDefault();

  return (
    <BubbleMenu
      editor={editor}
      options={{
        placement: coarse ? "bottom" : "top",
        offset: coarse ? 30 : 10,
        flip: true,
        shift: { padding: 8 },
      }}
      className="z-30"
    >
      <div
        onMouseDown={keep}
        role="toolbar"
        aria-label="Format selection"
        className="ed-bubble flex max-w-[calc(100vw-16px)] flex-wrap items-center justify-center gap-x-0.5 gap-y-0.5 rounded-2xl border border-border-strong bg-surface p-1 shadow-[var(--shadow-lg)]"
      >
        <div className="flex items-center gap-0.5">
          <button type="button" aria-label="Bold" aria-pressed={s.bold} className={`${btn(s.bold)} font-bold`} onClick={() => chain().toggleBold().run()}>B</button>
          <button type="button" aria-label="Italic" aria-pressed={s.italic} className={`${btn(s.italic)} font-serif text-[15px] italic`} onClick={() => chain().toggleItalic().run()}>I</button>
          <button type="button" aria-label="Heading" aria-pressed={s.h2} className={`${btn(s.h2)} font-semibold tabular-nums`} onClick={() => chain().toggleHeading({ level: 2 }).run()}>H2</button>
          <button type="button" aria-label="Subheading" aria-pressed={s.h3} className={`${btn(s.h3)} font-semibold tabular-nums`} onClick={() => chain().toggleHeading({ level: 3 }).run()}>H3</button>
        </div>
        <span aria-hidden className="mx-1 hidden h-5 w-px bg-border-strong sm:block" />
        <div className="flex items-center gap-0.5">
          <button type="button" aria-label="Bulleted list" aria-pressed={s.bullet} className={btn(s.bullet)} onClick={() => chain().toggleBulletList().run()}>
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><circle cx="4" cy="5.5" r=".9" fill="currentColor" /><circle cx="4" cy="10" r=".9" fill="currentColor" /><circle cx="4" cy="14.5" r=".9" fill="currentColor" /><path d="M8 5.5h9M8 10h9M8 14.5h9" /></svg>
          </button>
          <button type="button" aria-label="Numbered list" aria-pressed={s.ordered} className={btn(s.ordered)} onClick={() => chain().toggleOrderedList().run()}>
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M8 5.5h9M8 10h9M8 14.5h9" /><path d="M3 4.5l1-.5v3M3 9h2l-2 2.5h2M3 13.5h2l-1 1 1 1H3" strokeWidth="1.1" /></svg>
          </button>
          <button type="button" aria-label="Quote" aria-pressed={s.quote} className={btn(s.quote)} onClick={() => chain().toggleBlockquote().run()}>
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M4 11.5C4 8 5.8 6 8.5 5.5l.4 1.2C7.3 7.3 6.6 8.4 6.5 9.7H9v5H4zm7 0C11 8 12.8 6 15.5 5.5l.4 1.2c-1.6.6-2.3 1.7-2.4 3H16v5h-5z" /></svg>
          </button>
        </div>
        {/* Commenting on your own draft: the same gesture a reviewer uses, in the same place. */}
        {onComment && (
          <>
            <span aria-hidden className="mx-1 hidden h-5 w-px bg-border-strong sm:block" />
            <button type="button" aria-label="Comment on selection" className={btn(false)} onClick={onComment}>
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden><path d="M17 10a6 6 0 0 1-6 6H7l-3.5 2.2V15A6 6 0 0 1 8 3.5h3A6 6 0 0 1 17 10z" /></svg>
            </button>
          </>
        )}
      </div>
    </BubbleMenu>
  );
}
