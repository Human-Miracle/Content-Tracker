import { NextResponse } from "next/server";
import { getShareByToken, loadSharedNote } from "@/lib/queries";

type Ctx = { params: Promise<{ token: string; noteId: string }> };

/** PUBLIC. One note from inside a shared folder. 404 unless the note is really in it. */
export async function GET(_req: Request, { params }: Ctx) {
  const { token, noteId } = await params;
  const share = await getShareByToken(token);
  if (!share) return NextResponse.json({ error: "This link isn't available" }, { status: 404 });
  const payload = await loadSharedNote(share, noteId);
  if (!payload) return NextResponse.json({ error: "This link isn't available" }, { status: 404 });
  return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
}
