// Skeletons mirror the real geometry so nothing moves when the data lands.
import { cardBase } from "@/components/ui/Card";

export const Bone = ({ className = "" }: { className?: string }) => (
  <div className={`animate-pulse rounded-full bg-surface-2 ${className}`} />
);

export function NoteCardSkeleton() {
  return (
    <div className={`${cardBase} min-h-[104px] px-4 py-3.5`}>
      <div className="flex items-center gap-3">
        <Bone className="h-4 w-2/5" />
        <Bone className="ml-auto h-3 w-12" />
      </div>
      <Bone className="mt-2.5 h-3 w-4/5" />
      <div className="mt-4 flex gap-1.5">
        <Bone className="h-6 w-20" />
        <Bone className="h-6 w-14" />
        <Bone className="h-6 w-14" />
      </div>
    </div>
  );
}

export function NoteListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2.5" aria-busy="true" aria-label="Loading notes">
      {Array.from({ length: rows }, (_, i) => (
        <NoteCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function FolderCardSkeleton() {
  return (
    <div className={`${cardBase} p-2.5`}>
      <div className="h-[92px] animate-pulse rounded-[16px] bg-surface-2" />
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
