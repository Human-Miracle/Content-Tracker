import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifySessionToken } from "@/lib/auth";

const PUBLIC = [
  "/login",
  "/api/auth/login",
  "/manifest.webmanifest",
  "/sw.js",
  "/offline.html",
  // App Router icon conventions. A browser fetches these to draw the tab and the
  // install dialog, sometimes without the session cookie — gating them serves HTML.
  "/icon.svg",
  "/apple-icon.png",
];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.includes(pathname) || pathname.startsWith("/icons/")) return NextResponse.next();
  // Share links and the API behind them. Both resolve the token themselves and hand back a
  // 404 for anything it does not cover, so the passcode is not what keeps them honest.
  if (pathname.startsWith("/s/") || pathname.startsWith("/api/s/")) return NextResponse.next();

  if (await verifySessionToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next();

  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
