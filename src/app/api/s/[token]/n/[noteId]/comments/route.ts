import { NextResponse } from "next/server";
import { createCommentSchema } from "@/lib/api-types";
import { createComment, getShareByToken, listComments, loadSharedNote } from "@/lib/queries";

type Ctx = { params: Promise<{ token: string; noteId: string }> };
const gone = () => NextResponse.json({ error: "This link isn't available" }, { status: 404 });

/** One visitor cannot bury a note. Generous for a review, far short of a flood. */
const MAX_PER_NOTE = 300;

/** Resolves the token and proves the note sits inside the share. Every handler starts here. */
async function reach(token: string, noteId: string) {
  const share = await getShareByToken(token);
  if (!share) return null;
  const payload = await loadSharedNote(share, noteId);
  return payload ? share : null;
}

/** PUBLIC. Open threads only: a resolved one is the owner's business. */
export async function GET(_req: Request, { params }: Ctx) {
  const { token, noteId } = await params;
  if (!(await reach(token, noteId))) return gone();
  return NextResponse.json(await listComments(noteId, false), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request, { params }: Ctx) {
  const { token, noteId } = await params;
  const share = await reach(token, noteId);
  if (!share) return gone();
  if (!share.allowComments) return NextResponse.json({ error: "Comments are off for this link" }, { status: 403 });

  const parsed = createCommentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const existing = await listComments(noteId, true);
  if (existing.length >= MAX_PER_NOTE)
    return NextResponse.json({ error: "This note has all the comments it can hold" }, { status: 429 });

  const c = await createComment({
    noteId,
    shareId: share.id,
    byOwner: false,
    parentId: parsed.data.parentId ?? null,
    authorName: parsed.data.authorName,
    body: parsed.data.body,
    anchor: parsed.data.anchor,
  });
  return c ? NextResponse.json(c) : NextResponse.json({ error: "Invalid reply" }, { status: 400 });
}
