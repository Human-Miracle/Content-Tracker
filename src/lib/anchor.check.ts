// Run: npx tsx src/lib/anchor.check.ts
import assert from "node:assert/strict";
import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import type { JSONContent } from "@tiptap/core";
import { makeAnchor, resolveAnchor, quoteLabel } from "./anchor";

const schema = getSchema([StarterKit]);
const doc = (...paras: string[]): JSONContent => ({
  type: "doc",
  content: paras.map((text) => ({ type: "paragraph", content: text ? [{ type: "text", text }] : [] })),
});
const parse = (j: JSONContent) => schema.nodeFromJSON(j);

const A = parse(doc("The quick brown fox", "jumps over the lazy dog"));

// --- capture ---
// Positions: doc(0) para(1) "The quick brown fox" chars at 1..19, para close 20, next para opens 21.
const fox = makeAnchor(A, 17, 20);
assert.equal(fox.quote, "fox");
assert.equal(fox.prefix, "The quick brown ");
assert.equal(fox.suffix, "\njumps over the lazy dog");

// --- unchanged document: the recorded positions still hold ---
assert.deepEqual(resolveAnchor(A, fox), { from: 17, to: 20 });

// --- text inserted above: the quote has moved, the anchor follows ---
const B = parse(doc("A new opening line", "The quick brown fox", "jumps over the lazy dog"));
const movedFox = resolveAnchor(B, fox)!;
assert.ok(movedFox, "fox should still be found after an insertion above it");
assert.equal(B.textBetween(movedFox.from, movedFox.to), "fox");
assert.ok(movedFox.from > fox.from, "it should have moved later in the document");

// --- the same words twice: context decides which one ---
const C = parse(doc("The quick brown fox", "A slow brown fox", "jumps over the lazy dog"));
const picked = resolveAnchor(C, fox)!;
assert.equal(C.textBetween(picked.from, picked.to), "fox");
assert.ok(picked.from < 25, `expected the first fox, got position ${picked.from}`);

const slow = makeAnchor(C, 35, 38); // the fox in "A slow brown fox"
assert.equal(slow.quote, "fox");
assert.equal(slow.prefix, "The quick brown fox\nA slow brown ");
const pickedSlow = resolveAnchor(C, slow)!;
assert.ok(pickedSlow.from > 25, `expected the second fox, got position ${pickedSlow.from}`);

// --- the words are gone: the comment is orphaned, not misplaced ---
const D = parse(doc("Nothing of the kind remains here"));
assert.equal(resolveAnchor(D, fox), null);

// --- a quote spanning a paragraph break survives the round trip ---
const across = makeAnchor(A, 17, 27);
assert.equal(across.quote, "fox\njumps");
assert.deepEqual(resolveAnchor(A, across), { from: 17, to: 27 });

// --- headings and lists flatten the same way ---
const E = parse({
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Cold open" }] },
    {
      type: "bulletList",
      content: [
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Hook them fast" }] }] },
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Then pay it off" }] }] },
      ],
    },
  ],
});
const hook = makeAnchor(E, 14, 18);
assert.equal(hook.quote, "Hook");
assert.equal(hook.prefix, "Cold open\n");
assert.deepEqual(resolveAnchor(E, hook), { from: 14, to: 18 });

// --- empty and degenerate input ---
assert.equal(resolveAnchor(A, { quote: "", prefix: "", suffix: "", from: 1, to: 1 }), null);
assert.equal(resolveAnchor(parse(doc("")), fox), null);

// --- labels ---
assert.equal(quoteLabel("  lots   of\n whitespace "), "lots of whitespace");
assert.equal(quoteLabel("abcdefghij", 5), "abcd…");

console.log("anchor.check.ts ok");
