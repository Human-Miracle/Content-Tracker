import { NextResponse } from "next/server";
import { setStepSchema } from "@/lib/api-types";
import { isValidStepKey } from "@/lib/platforms";
import { setStep } from "@/lib/queries";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const parsed = setStepSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !isValidStepKey(parsed.data.stepKey))
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  const r = await setStep(id, parsed.data.stepKey, parsed.data.done);
  if (r === null) return NextResponse.json({ error: "Note not found" }, { status: 404 });
  if (r === "invalid") return NextResponse.json({ error: "Step does not apply to this note" }, { status: 400 });
  return NextResponse.json(r);
}
