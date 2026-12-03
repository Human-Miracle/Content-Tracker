import { NextResponse } from "next/server";
import { createNoteSchema } from "@/lib/api-types";
import { createNote, folderExists, listNotes } from "@/lib/queries";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const folderId = sp.get("folderId");
  const unfiled = sp.get("unfiled") === "1";
  const q = sp.get("q") ?? undefined;
  return NextResponse.json(await listNotes({ folderId, unfiled, q }));
}

export async function POST(req: Request) {
  const parsed = createNoteSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  if (parsed.data.folderId && !(await folderExists(parsed.data.folderId)))
    return NextResponse.json({ error: "Folder not found" }, { status: 404 });
  return NextResponse.json(await createNote(parsed.data));
}
