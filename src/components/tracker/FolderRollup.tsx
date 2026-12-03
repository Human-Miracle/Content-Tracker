import type { Folder } from "@/lib/api-types";
import { accentClass, accentOf } from "@/lib/accent";
import { PLATFORMS } from "@/lib/platforms";
import { ProgressBar } from "@/components/ui/Progress";

const ORDER = ["written", "shot", "edited", ...PLATFORMS.map((p) => `posted_${p.key}`)];
const short = (k: string) =>
  k === "written" ? "Written" : k === "shot" ? "Shot" : k === "edited" ? "Edited" : (PLATFORMS.find((p) => `posted_${p.key}` === k)?.short ?? k);

/** Slim progress in the folder's own colour, plus per-step counts. */
export function FolderRollup({ folder }: { folder: Folder }) {
  const entries = ORDER.filter((k) => folder.rollup[k]?.total).map((k) => [k, folder.rollup[k]] as const);
  if (!folder.noteCount || entries.length === 0) {
    return <p className="text-[12px] text-text-3">Nothing to track yet</p>;
  }
  const total = entries.reduce((a, [, v]) => a + v.total, 0);
  const done = entries.reduce((a, [, v]) => a + v.done, 0);
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className={`space-y-2 ${accentClass(accentOf(folder))}`}>
      <div className="flex items-center gap-3">
        <ProgressBar done={done} total={total} className="flex-1" />
        <span className="w-9 text-right text-[12px] font-medium tabular-nums text-text-2">{pct}%</span>
      </div>
      <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-text-3">
        {entries.map(([k, v]) => (
          <span key={k} className="whitespace-nowrap tabular-nums">
            {short(k)}{" "}
            <span className={v.done === v.total ? "font-medium text-done" : "text-text-2"}>
              {v.done}/{v.total}
            </span>
          </span>
        ))}
      </p>
    </div>
  );
}
