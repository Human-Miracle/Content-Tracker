// Skeletons mirror the real geometry so nothing moves when the data lands.
import { cardBase } from "@/components/ui/Card";
import { NOTE_GRID } from "./noteGrid";

export const Bone = ({ className = "" }: { className?: string }) => (
  <div className={`animate-pulse rounded-full bg-surface-2 ${className}`} />
);

/** Matches NoteCard: top line + mark, title, rule, four preview lines, footer. */
export function NoteCardSkeleton() {
  return (
    <div className="rounded-[20px] border border-border bg-surface p-4 sm:p-[18px]">
      <div className="flex items-start gap-2">
        <Bone className="mt-1 h-3 w-14" />
        <Bone className="ml-auto h-8 w-8 rounded-[10px]" />
      </div>
      <Bone className="mt-3 h-4 w-3/5" />
      <div className="mt-3 h-px w-full border-t border-dashed border-border" />
      <div className="mt-3 min-h-[60px] space-y-2">
        <Bone className="h-3 w-full" />
        <Bone className="h-3 w-[92%]" />
        <Bone className="h-3 w-[84%]" />
        <Bone className="h-3 w-2/3" />
      </div>
      <div className="mt-3 flex min-h-[26px] items-center gap-2">
        <Bone className="h-3.5 w-3.5" />
        <Bone className="h-3 w-16" />
        <Bone className="ml-auto h-3 w-14" />
      </div>
    </div>
  );
}

export function NoteListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="@container" aria-busy="true" aria-label="Loading notes">
      <div className={NOTE_GRID}>
        {Array.from({ length: rows }, (_, i) => (
          <NoteCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

export function FolderCardSkeleton() {
  return (
    <div className={`${cardBase} p-2.5`}>
      <div className="h-[96px] animate-pulse rounded-[16px] bg-surface-2" />
      <div className="px-1.5 pt-3 pb-1">
        <Bone className="h-4 w-1/2" />
        <Bone className="mt-2 h-3 w-16" />
        <Bone className="mt-3 h-1.5 w-full" />
        <div className="mt-2.5 flex h-8 items-center gap-2">
          <Bone className="h-3 w-24" />
          <Bone className="ml-auto h-8 w-8" />
        </div>
      </div>
    </div>
  );
}

export function FolderGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 min-[900px]:grid-cols-3" aria-busy="true" aria-label="Loading folders">
      {Array.from({ length: count }, (_, i) => (
        <FolderCardSkeleton key={i} />
      ))}
    </div>
  );
}
