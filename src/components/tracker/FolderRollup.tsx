import type { Folder } from "@/lib/api-types";
import { accentClass, accentOf } from "@/lib/accent";
import { PLATFORMS, PRODUCTION_STEPS } from "@/lib/platforms";
import { ProgressRing } from "@/components/ui/Progress";
import { StatusGlyph, type StatusState } from "@/components/ui/Status";

const ORDER = [...PRODUCTION_STEPS.map((s) => s.key), ...PLATFORMS.map((p) => `posted_${p.key}`)] as string[];

const labelOf = (k: string) =>
  PRODUCTION_STEPS.find((s) => s.key === k)?.label ?? PLATFORMS.find((p) => `posted_${p.key}` === k)?.label ?? k;

/** A ring for the whole folder, then one dotted row per step — the same language as the board. */
export function FolderRollup({ folder }: { folder: Folder }) {
  const entries = ORDER.filter((k) => folder.rollup[k]?.total).map((k) => [k, folder.rollup[k]] as const);
  if (!folder.noteCount || entries.length === 0) {
    return <p className="text-[12px] text-text-3">Nothing to track yet</p>;
  }
  const total = entries.reduce((a, [, v]) => a + v.total, 0);
  const done = entries.reduce((a, [, v]) => a + v.done, 0);
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className={accentClass(accentOf(folder))}>
      <div className="flex items-center gap-3">
        <ProgressRing done={done} total={total} size={52}>
          <span className="text-[14px] font-bold tabular-nums tracking-[-0.02em]">
            {pct}
            <span className="text-[9px] font-semibold text-text-3">%</span>
          </span>
        </ProgressRing>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3">Steps done</p>
          <p className="mt-0.5 text-[13px] font-medium tabular-nums text-text-2">
            {done}/{total}
          </p>
        </div>
      </div>

      <ul className="mt-3 sm:grid sm:grid-cols-2 sm:gap-x-6">
        {entries.map(([k, v]) => {
          const state: StatusState = v.done === v.total ? "done" : v.done > 0 ? "progress" : "empty";
          return (
            <li
              key={k}
              className="flex min-h-9 items-center gap-2.5 border-b border-dashed border-border last:border-b-0 sm:[&:nth-last-child(-n+2)]:border-b-0"
            >
              <StatusGlyph state={state} size={16} />
              <span className={`min-w-0 flex-1 truncate text-[13px] ${state === "done" ? "text-text-2 line-through decoration-[1.5px]" : "text-text"}`}>
                {labelOf(k)}
              </span>
              <span className="shrink-0 text-[12px] tabular-nums text-text-3">
                <span className={state === "done" ? "font-medium text-[var(--c)]" : "text-text-2"}>{v.done}</span>/{v.total}
              </span>
            </li>
          );
        })}
      </ul>

    </div>
  );
}
