/**
 * Colour identity for folders. A series gets a colour the way a notebook gets a cover:
 * it makes the library scannable and gives each note somewhere to belong.
 *
 * Pure module — safe on the server and the client. The actual values live in globals.css
 * as `--a-<key>` / `--a-<key>-tint` / `--a-<key>-edge`, so dark mode is handled by CSS.
 */

export const ACCENTS = ["violet", "blue", "teal", "green", "amber", "orange", "rose", "pink"] as const;
export type AccentKey = (typeof ACCENTS)[number] | "slate";

/** Tuple form for zod enums. Includes "slate", which is assignable but never auto-picked. */
export const ACCENT_KEYS = [...ACCENTS, "slate"] as [AccentKey, ...AccentKey[]];

export const ACCENT_LABELS: Record<AccentKey, string> = {
  violet: "Violet",
  blue: "Blue",
  teal: "Teal",
  green: "Green",
  amber: "Amber",
  orange: "Orange",
  rose: "Rose",
  pink: "Pink",
  slate: "Slate",
};

export function isAccentKey(v: unknown): v is AccentKey {
  return typeof v === "string" && (ACCENT_KEYS as readonly string[]).includes(v);
}

/** Stable colour from an id, so a folder keeps its colour across devices without storing one. */
export function autoAccent(seed: string): AccentKey {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return ACCENTS[h % ACCENTS.length];
}

/** The colour to paint a folder (or anything carrying a folder's identity). */
export function accentOf(f: { id: string; color?: string | null } | null | undefined): AccentKey {
  if (!f) return "slate"; // unfiled notes read as neutral
  return isAccentKey(f.color) ? f.color : autoAccent(f.id);
}

/**
 * Class that binds --c / --c-tint / --c-edge for a subtree.
 * Use with Tailwind arbitrary values: `bg-[var(--c-tint)] text-[var(--c)] border-[var(--c-edge)]`.
 */
export function accentClass(k: AccentKey): string {
  return `accent-${k}`;
}
