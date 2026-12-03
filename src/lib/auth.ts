// Passcode auth. One private passcode; entering it on any device (laptop, phone) issues a
// long-lived signed cookie for that device. All devices read/write the same data.
// Uses Web Crypto so it works in both proxy.ts and route handlers.
export const COOKIE = "ct_session";
export const MAX_AGE = 60 * 60 * 24 * 365; // 1 year

const enc = new TextEncoder();

async function hmac(message: string): Promise<string> {
  const secret = (process.env.SESSION_SECRET ?? "") + (process.env.APP_PASSCODE ?? "");
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function createSessionToken(): Promise<string> {
  const issued = Date.now().toString();
  return `${issued}.${await hmac(issued)}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token || !process.env.APP_PASSCODE || !process.env.SESSION_SECRET) return false;
  const [issued, sig] = token.split(".");
  if (!issued || !sig) return false;
  if (Date.now() - Number(issued) > MAX_AGE * 1000) return false;
  return safeEqual(sig, await hmac(issued));
}

export async function checkPasscode(input: string): Promise<boolean> {
  const real = process.env.APP_PASSCODE ?? "";
  if (!real) return false;
  // compare via HMAC so length differences don't leak timing
  return safeEqual(await hmac("pc:" + input), await hmac("pc:" + real));
}
