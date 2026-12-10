# Sharing & comments

A note or a folder can be handed to someone as a **read-only link**. They can read it and leave
comments on passages of it. They can't change a word, and they can't reach anything else.

Sending a link **by email** is deliberately not built — see `BACKLOG.md`.

## The shape of it

- One live share per subject. `startShare` is idempotent: asking twice gives the same link.
- The share row's **id is the URL token** — 24 nanoid characters, ~143 bits. "Stop sharing"
  deletes the row, so every copy of the link dies at once, and sharing again mints a new one.
- Comments survive a revoke (`comments.shareId` is `ON DELETE SET NULL`). The link was the
  delivery; the feedback is the point.
- Nothing about a share is secret except the token. There is no second password, and the
  passcode is never involved.

## Routes

Public — listed in `src/proxy.ts` and reachable with no cookie:

| | |
|---|---|
| `/s/{token}` | a shared note, or the index of a shared folder |
| `/s/{token}/{noteId}` | a note inside a shared folder |
| `GET /api/s/{token}` | the payload the page renders |
| `GET /api/s/{token}/n/{noteId}` | one note, **404 unless it is really inside the share** |
| `GET\|POST /api/s/{token}/n/{noteId}/comments` | open threads; posting needs `allowComments` |

Owner-only, behind the passcode: `GET|POST /api/shares`, `PATCH|DELETE /api/shares/{token}`,
`GET|POST /api/notes/{id}/comments`, `PATCH|DELETE /api/comments/{id}`.

What a visitor is never given: the passcode, a route into the app, or any id that reaches one.
`SharePayload` carries a folder's name, emoji and **resolved** colour — not its id — so an
auto-coloured folder looks the same to them as it does to the owner.

Share pages register no service worker (`PWARegister` skips `/s/`), so none of the owner's
writing is cached on a stranger's device and they are never offered the app to install.
Every page under `/s/` is `noindex, nofollow`.

## How a comment stays attached

`src/lib/anchor.ts`. A comment stores the text it was left on, up to 40 characters either side,
and the positions as they were. To find itself again it tries those positions, then scores every
occurrence of the quote on how much of its old context it still carries.

So a comment survives the owner rewriting the paragraph above it, and tells two identical
sentences apart. When the words themselves are gone the thread is **orphaned**, not moved: it
keeps its place at the end of the rail, marked "This passage has since been rewritten". Nothing
is ever silently re-pointed at the wrong sentence. Covered by `src/lib/anchor.check.ts`
(`npx tsx src/lib/anchor.check.ts`).

Resolution is client-side because it needs a real ProseMirror document; the server only stores
the five fields.

## `CommentSurface`

`src/components/comments/CommentSurface.tsx` serves both sides of a share — the visitor reading a
read-only copy and the owner in their own editor. Only `canComment` / `canResolve` differ, so the
two can't drift apart.

Two things a host must do:

1. **Register the plugin.** The editor's extensions must include `CommentHighlights` from
   `./highlights`, or `setHighlights()` dispatches into nothing and no wash appears.
2. **Keep the `api` object stable** (`useMemo`). Every change to it re-anchors every thread.

The selection button is driven by the browser's own selection and `view.posAtDOM`, **not**
`editor.state.selection`: a read-only view has `contenteditable` off, so ProseMirror never sees
a selection at all and anything built on editor state would simply never appear for a visitor.

Highlights are ProseMirror **decorations**, not marks — a mark would be part of the document and
would be saved, undone and synced with the writing. A comment is not the writing.

In the owner's editor the formatting bar already owns the selection, so `NoteScreen` passes
`bubble={false}` and drives `pendingAnchor` from `BubbleBar`'s comment button instead.
