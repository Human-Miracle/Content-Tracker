/**
 * The wash under commented text.
 *
 * Decorations rather than marks, deliberately: a mark would be part of the document and would
 * be saved, undone and synced along with the writing. A comment is not the writing. Decorations
 * live beside the document, map themselves through edits, and leave no trace in the JSON.
 */
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as PMNode } from "@tiptap/pm/model";
import type { Editor } from "@tiptap/react";

export type HighlightSpan = { id: string; from: number; to: number; active?: boolean };

export const highlightKey = new PluginKey<DecorationSet>("commentHighlights");

function build(doc: PMNode, spans: HighlightSpan[]): DecorationSet {
  const max = doc.content.size;
  const decos = spans
    .filter((s) => s.from >= 0 && s.from < s.to && s.to <= max)
    .map((s) =>
      Decoration.inline(s.from, s.to, {
        class: `cmt-mark${s.active ? " is-active" : ""}`,
        "data-comment": s.id,
      }),
    );
  return DecorationSet.create(doc, decos);
}

export const CommentHighlights = Extension.create({
  name: "commentHighlights",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: highlightKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, set) {
            const next = tr.getMeta(highlightKey) as HighlightSpan[] | undefined;
            // Between refreshes the set maps itself forward, so a highlight tracks the words
            // it sits on while the owner types rather than drifting a character at a time.
            return next ? build(tr.doc, next) : set.map(tr.mapping, tr.doc);
          },
        },
        props: { decorations: (state) => highlightKey.getState(state) },
      }),
    ];
  },
});

/** Replace every highlight. Kept out of the undo stack: this is not an edit. */
export function setHighlights(editor: Editor, spans: HighlightSpan[]) {
  const tr = editor.state.tr;
  tr.setMeta(highlightKey, spans);
  tr.setMeta("addToHistory", false);
  editor.view.dispatch(tr);
}
