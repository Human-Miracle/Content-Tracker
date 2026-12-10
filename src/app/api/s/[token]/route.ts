import { NextResponse } from "next/server";
import { loadShare, recordShareView } from "@/lib/queries";

type Ctx = { params: Promise<{ token: string }> };

/**
 * PUBLIC. Everything a visitor is allowed to see, and nothing else: no folder or note ids
 * they could use against the owner-only API, no tokens for anything they weren't given.
 * An unknown, revoked or deleted-subject token is a plain 404 — it never says which.
 */
export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  const payload = await loadShare(token);
  if (!payload) return NextResponse.json({ error: "This link isn't available" }, { status: 404 });
  await recordShareView(token);
  return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
}
