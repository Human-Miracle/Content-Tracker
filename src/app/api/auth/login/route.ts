import { NextResponse } from "next/server";
import { COOKIE, MAX_AGE, checkPasscode, createSessionToken } from "@/lib/auth";

// naive in-memory throttle (per instance) — enough to blunt guessing
const fails = new Map<string, { n: number; t: number }>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const f = fails.get(ip);
  if (f && f.n >= 8 && Date.now() - f.t < 15 * 60_000)
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });

  const { passcode } = (await req.json().catch(() => ({}))) as { passcode?: string };
  if (!passcode || !(await checkPasscode(passcode))) {
    fails.set(ip, { n: (f?.n ?? 0) + 1, t: Date.now() });
    return NextResponse.json({ error: "Wrong passcode" }, { status: 401 });
  }
  fails.delete(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await createSessionToken(), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE,
  });
  return res;
}
