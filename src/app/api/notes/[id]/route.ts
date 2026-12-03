import { NextResponse } from "next/server";
import { updateNoteSchema } from "@/lib/api-types";
import { deleteNote, folderExists, getNote, updateNote } from "@/lib/queries";

type Ctx = { params: Promise<{ id: string }> };
const notFound = () => NextResponse.json({ error: "Note not found" }, { status: 404 });

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const n = await getNote(id);
  return n ? NextResponse.json(n) : notFound();
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const parsed = updateNoteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  if (parsed.data.folderId && !(await folderExists(parsed.data.folderId)))
    return NextResponse.json({ error: "Folder not found" }, { status: 404 });
  const n = await updateNote(id, parsed.data);
  return n ? NextResponse.json(n) : notFound();
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return (await deleteNote(id)) ? NextResponse.json({ ok: true }) : notFound();
}
