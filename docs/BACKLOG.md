# Backlog

Things decided but deliberately not built yet. Each entry says what was already done towards it,
so picking it up doesn't start from nothing.

## Send a share link by email

**Deferred by the owner** when sharing was built ("let's leave the send to email for now, we can
do that later"). Link sharing shipped without it.

What is already in place:

- `shares` rows carry everything an invite would need: the token, `allowComments`, `createdAt`,
  and `viewCount` / `lastViewedAt` so a sent link can be shown as opened or not.
- The share dialog already produces the exact URL an email would carry.

What building it would involve:

1. A provider. Resend is the natural fit on Vercel and needs no npm dependency — their REST API
   takes a plain `fetch`. It needs `RESEND_API_KEY` and a verified sender domain, both set as
   Vercel environment variables, never committed.
2. A `share_recipients` table (`id`, `shareId`, `email`, `sentAt`, `openedAt`) so the dialog can
   show who a link went to and when. Deliberately not added yet: an empty table nothing writes to
   is worse than no table.
3. `POST /api/shares/{token}/email` taking a list of addresses, rate-limited per share.
4. A fallback for before the key is configured: `mailto:` with the recipient, subject and link
   pre-filled, which works with zero setup but sends from the owner's own mail client.
5. A plain, un-branded email template — the link, who it is from, and nothing that looks like
   marketing. No tracking pixel.

Worth deciding at the time: whether an emailed link should be **personal** (one token per
recipient, so comments are attributed automatically and a forwarded link can read but not
comment). That was offered and not chosen; the current model is one link per note or folder.
