import { NextResponse } from "next/server";
import { createCommentSchema } from "@/lib/api-types";
import { createComment, getNote, listComments } from "@/lib/queries";

type Ctx = { params: Promise<{ id: string }> };

/** The owner's view: resolved threads included, so nothing is lost, only tidied away. */
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return NextResponse.json(await listComments(id, true));
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await getNote(id))) return NextResponse.json({ error: "Note not found" }, { status: 404 });
  const parsed = createCommentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  const c = await createComment({
    noteId: id,
    shareId: null,
    byOwner: true,
    parentId: parsed.data.parentId ?? null,
    authorName: parsed.data.authorName,
    body: parsed.data.body,
    anchor: parsed.data.anchor,
  });
  return c ? NextResponse.json(c) : NextResponse.json({ error: "Invalid reply" }, { status: 400 });
}
