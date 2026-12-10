"use client";
/**
 * How far the piece has got, stated rather than offered.
 *
 * The app's StepChips are buttons; here the same marks are plain text, with no hover, no
 * pressed state and no hit area — a visitor should never reach for something that cannot
 * move. One label announces the whole row, so a screen reader hears a sentence instead of
 * a list of toggles.
 */
import type { StepState } from "@/lib/api-types";
import { PLATFORMS, PRODUCTION_STEPS } from "@/lib/platforms";
import { StatusGlyph } from "@/components/ui/Status";

/** Production steps keep their word; a platform shows its short code, as on a note card. */
function label(key: string): { full: string; short: string; production: boolean } {
  const prod = PRODUCTION_STEPS.find((s) => s.key === key);
  if (prod) return { full: prod.label, short: prod.label, production: true };
  const p = PLATFORMS.find((x) => `posted_${x.key}` === key);
  return { full: p ? `Posted on ${p.label}` : key, short: p?.short ?? key, production: false };
}

export function StepTrail({ steps, className = "" }: { steps: StepState[]; className?: string }) {
  if (steps.length === 0) return null;
  const done = steps.filter((s) => s.done).length;

  return (
    <div
      role="img"
      aria-label={`Progress: ${done} of ${steps.length} steps done`}
      className={`flex flex-wrap items-center gap-x-1.5 gap-y-2 ${className}`}
    >
      {steps.map((s) => {
        const { full, short, production } = label(s.key);
        return (
          <span
            key={s.key}
            title={`${full} — ${s.done ? "done" : "not yet"}`}
            className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface pl-1.5 pr-2.5"
          >
            <StatusGlyph state={s.done ? "done" : "empty"} size={15} />
            <span
              className={`text-[11px] font-semibold leading-none ${production ? "" : "tracking-[0.04em]"} ${
                s.done ? "text-text-2" : "text-text-3"
              }`}
            >
              {production ? full : short}
            </span>
          </span>
        );
      })}
    </div>
  );
}
