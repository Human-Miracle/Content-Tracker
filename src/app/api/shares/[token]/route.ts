import { NextResponse } from "next/server";
import { updateShareSchema } from "@/lib/api-types";
import { getShareByToken, setShareComments, deleteShareFor } from "@/lib/queries";

type Ctx = { params: Promise<{ token: string }> };
const notFound = () => NextResponse.json({ error: "Share not found" }, { status: 404 });

export async function PATCH(req: Request, { params }: Ctx) {
  const { token } = await params;
  const parsed = updateShareSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  const s = await setShareComments(token, parsed.data.allowComments);
  return s ? NextResponse.json(s) : notFound();
}

/** Stop sharing. The link dies for everyone; the comments left through it stay. */
export async function DELETE(_req: Request, { params }: Ctx) {
  const { token } = await params;
  const share = await getShareByToken(token);
  if (!share) return notFound();
  await deleteShareFor(share.kind, (share.kind === "note" ? share.noteId : share.folderId)!);
  return NextResponse.json({ ok: true });
}
