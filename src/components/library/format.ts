// Small formatting helpers shared by the shell, library and editor.

const EMOJI_RE = /^(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*|\p{Regional_Indicator}{2})\s*/u;

/** "🎬 Reels" -> { emoji: "🎬", name: "Reels" }. Lets people type an emoji inline instead of using a picker. */
export function splitEmoji(raw: string): { emoji: string | null; name: string } {
  const s = raw.trim();
  const m = s.match(EMOJI_RE);
  if (m && s.length > m[0].length) return { emoji: m[1], name: s.slice(m[0].length).trim() };
  return { emoji: null, name: s };
}

export const folderLabel = (f: { emoji: string | null; name: string }) => (f.emoji ? `${f.emoji} ${f.name}` : f.name);

export function relTime(iso: string, now = Date.now()): string {
  const t = new Date(iso).getTime();
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d === 1) return "yesterday";
  if (d < 7) return `${d}d ago`;
  const date = new Date(iso);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
