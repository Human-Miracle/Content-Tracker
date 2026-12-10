/**
 * Where a comment points.
 *
 * ProseMirror positions alone are no good: the owner keeps writing, and a position recorded
 * on Tuesday points at the wrong words by Thursday. So a comment stores the text it was left
 * on, a little of the text either side, and the positions as they were — then re-finds itself
 * in whatever the document has since become. This is the W3C text-quote selector idea, pared
 * down to what one note needs.
 *
 * Resolution is client-side on purpose: it needs a real document, and the server only ever
 * stores the five fields.
 */
import type { Node as PMNode } from "@tiptap/pm/model";

export type Anchor = {
  /** The highlighted text itself. */
  quote: string;
  /** Up to CONTEXT characters before and after, to tell repeated quotes apart. */
  prefix: string;
  suffix: string;
  /** Positions when the comment was left. A hint, not the truth. */
  from: number;
  to: number;
};

export const CONTEXT = 40;
/** A quote longer than this is stored truncated; nobody highlights a whole script to comment on it. */
export const MAX_QUOTE = 600;

type Flat = { text: string; map: number[] };

/**
 * The document as one string, with map[i] holding the document position of character i.
 * Text blocks are joined by a newline so a quote can never silently run across a paragraph
 * break that is no longer there.
 */
function flatten(doc: PMNode): Flat {
  let text = "";
  const map: number[] = [];
  doc.descendants((node, pos) => {
    if (node.isTextblock) {
      if (text.length) {
        text += "\n";
        map.push(pos);
      }
      return true;
    }
    if (node.isText) {
      const t = node.text ?? "";
      text += t;
      for (let i = 0; i < t.length; i++) map.push(pos + i);
      return false;
    }
    return true;
  });
  return { text, map };
}

/** First string index whose position is at or after `pos`. The map ascends, so: binary search. */
function indexOfPos(map: number[], pos: number): number {
  let lo = 0;
  let hi = map.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (map[mid] < pos) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function rangeAt(flat: Flat, start: number, length: number): { from: number; to: number } | null {
  const { map } = flat;
  if (!map.length || start >= map.length) return null;
  const lastIdx = Math.min(start + length, map.length) - 1;
  return { from: map[start], to: map[lastIdx] + 1 };
}

/** How many characters the end of `a` shares with the end of `b`. */
function commonSuffix(a: string, b: string): number {
  let n = 0;
  while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++;
  return n;
}

function commonPrefix(a: string, b: string): number {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n++;
  return n;
}

/** Capture the passage between two document positions. */
export function makeAnchor(doc: PMNode, from: number, to: number): Anchor {
  const flat = flatten(doc);
  const si = indexOfPos(flat.map, from);
  const ei = indexOfPos(flat.map, to);
  return {
    quote: flat.text.slice(si, ei).slice(0, MAX_QUOTE),
    prefix: flat.text.slice(Math.max(0, si - CONTEXT), si),
    suffix: flat.text.slice(ei, ei + CONTEXT),
    from,
    to,
  };
}

/**
 * Find the passage in the document as it stands now, or null if the words are gone.
 *
 * The recorded positions are tried first — the common case, where nothing above the comment
 * has changed. Otherwise every occurrence of the quote is scored on how much of the stored
 * context it still carries, with distance from the old position breaking ties.
 */
export function resolveAnchor(doc: PMNode, a: Anchor): { from: number; to: number } | null {
  if (!a.quote) return null;
  const flat = flatten(doc);
  const { text } = flat;

  const hint = indexOfPos(flat.map, a.from);
  if (text.startsWith(a.quote, hint)) return rangeAt(flat, hint, a.quote.length);

  let best = -1;
  let bestScore = -Infinity;
  for (let i = text.indexOf(a.quote); i !== -1; i = text.indexOf(a.quote, i + 1)) {
    const pre = text.slice(Math.max(0, i - a.prefix.length), i);
    const suf = text.slice(i + a.quote.length, i + a.quote.length + a.suffix.length);
    // Context is worth far more than proximity: text moves, its neighbours travel with it.
    const score = commonSuffix(pre, a.prefix) + commonPrefix(suf, a.suffix) - Math.abs(i - hint) / 10000;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best === -1 ? null : rangeAt(flat, best, a.quote.length);
}

/** A one-line version of the quote, for listing a comment away from the text. */
export function quoteLabel(quote: string, max = 80): string {
  const s = quote.replace(/\s+/g, " ").trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}
