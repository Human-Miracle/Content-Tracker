import { NextResponse } from "next/server";
import { listNotes } from "@/lib/queries";

export async function GET() {
  return NextResponse.json(await listNotes());
}
