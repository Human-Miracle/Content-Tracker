import { NextResponse } from "next/server";
import { createShareSchema } from "@/lib/api-types";
import { createShare, listShares } from "@/lib/queries";

/** Owner-only: behind the passcode, like everything outside the PUBLIC list in proxy.ts. */
export async function GET() {
  return NextResponse.json(await listShares());
}

export async function POST(req: Request) {
  const parsed = createShareSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  const { kind, id, allowComments } = parsed.data;
  const share = await createShare(kind, id, allowComments);
  return share
    ? NextResponse.json(share)
    : NextResponse.json({ error: `${kind === "note" ? "Note" : "Folder"} not found` }, { status: 404 });
}
