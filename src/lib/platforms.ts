// Single source of truth for platforms and tracker steps.
export const PLATFORMS = [
  { key: "instagram", label: "Instagram", short: "IG" },
  { key: "tiktok", label: "TikTok", short: "TT" },
  { key: "youtube", label: "YouTube", short: "YT" },
  { key: "facebook", label: "Facebook", short: "FB" },
  { key: "x", label: "X", short: "X" },
  { key: "linkedin", label: "LinkedIn", short: "in" },
] as const;

export type PlatformKey = (typeof PLATFORMS)[number]["key"];
export const PLATFORM_KEYS = PLATFORMS.map((p) => p.key) as [PlatformKey, ...PlatformKey[]];

// Production steps apply to scripts (videos). Posts skip straight to publishing.
export const PRODUCTION_STEPS = [
  { key: "written", label: "Written" },
  { key: "shot", label: "Shot" },
  { key: "edited", label: "Edited" },
] as const;
export type ProductionStepKey = (typeof PRODUCTION_STEPS)[number]["key"];

export type PostedStepKey = `posted_${PlatformKey}`;
export type StepKey = ProductionStepKey | PostedStepKey;

export const postedKey = (p: PlatformKey): PostedStepKey => `posted_${p}`;

export function isValidStepKey(k: string): k is StepKey {
  return (
    PRODUCTION_STEPS.some((s) => s.key === k) ||
    PLATFORMS.some((p) => k === `posted_${p.key}`)
  );
}

export type NoteType = "script" | "post";

/** Ordered steps that apply to a note, given its type and target platforms. */
export function stepsFor(type: NoteType, platforms: PlatformKey[]): StepKey[] {
  const prod: StepKey[] = type === "script" ? PRODUCTION_STEPS.map((s) => s.key) : ["written"];
  const posted = PLATFORMS.filter((p) => platforms.includes(p.key)).map((p) => postedKey(p.key));
  return [...prod, ...posted];
}
