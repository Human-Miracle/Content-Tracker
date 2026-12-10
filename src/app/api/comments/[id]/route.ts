import { NextResponse } from "next/server";
import { updateCommentSchema } from "@/lib/api-types";
import { deleteComment, setCommentResolved } from "@/lib/queries";

type Ctx = { params: Promise<{ id: string }> };
const notFound = () => NextResponse.json({ error: "Comment not found" }, { status: 404 });

/** Resolve or reopen. Only the owner can: this route is behind the passcode. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const parsed = updateCommentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  const c = await setCommentResolved(id, parsed.data.resolved);
  return c ? NextResponse.json(c) : notFound();
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return (await deleteComment(id)) ? NextResponse.json({ ok: true }) : notFound();
}
