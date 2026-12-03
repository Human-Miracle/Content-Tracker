import { NextResponse } from "next/server";
import { updateFolderSchema } from "@/lib/api-types";
import { deleteFolder, updateFolder } from "@/lib/queries";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const parsed = updateFolderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  const f = await updateFolder(id, parsed.data);
  return f ? NextResponse.json(f) : NextResponse.json({ error: "Folder not found" }, { status: 404 });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return (await deleteFolder(id)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Folder not found" }, { status: 404 });
}
