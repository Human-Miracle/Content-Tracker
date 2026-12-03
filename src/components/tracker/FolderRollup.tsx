import type { Folder } from "@/lib/api-types";
import { PLATFORMS } from "@/lib/platforms";

const ORDER = ["written", "shot", "edited", ...PLATFORMS.map((p) => `posted_${p.key}`)];
const short = (k: string) =>
  k === "written" ? "Written" : k === "shot" ? "Shot" : k === "edited" ? "Edited" : (PLATFORMS.find((p) => `posted_${p.key}` === k)?.short ?? k);

export function FolderRollup({ folder }: { folder: Folder }) {
  if (!folder.noteCount) return <p className="text-sm text-text-3">No notes yet</p>;
  const entries = ORDER.filter((k) => folder.rollup[k]?.total).map((k) => [k, folder.rollup[k]] as const);
  const total = entries.reduce((a, [, v]) => a + v.total, 0);
  const done = entries.reduce((a, [, v]) => a + v.done, 0);
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Overall progress">
          <div className="h-full rounded-full bg-done transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-xs tabular-nums text-text-2">{pct}%</span>
      </div>
      {entries.length > 0 && (
        <p className="flex flex-wrap gap-x-2 text-xs text-text-2">
          {entries.map(([k, v], i) => (
            <span key={k} className="whitespace-nowrap tabular-nums">
              {i > 0 && <span className="mr-2 text-text-3">·</span>}
              {short(k)} <span className={v.done === v.total ? "text-done" : ""}>{v.done}/{v.total}</span>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
