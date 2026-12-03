import { NextResponse } from "next/server";
import { createFolderSchema } from "@/lib/api-types";
import { createFolder, listFolders } from "@/lib/queries";

export async function GET() {
  return NextResponse.json(await listFolders());
}

export async function POST(req: Request) {
  const parsed = createFolderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  return NextResponse.json(await createFolder(parsed.data));
}
