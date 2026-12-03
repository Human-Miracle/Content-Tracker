// Skeletons match the real rows' heights so nothing shifts when data lands.
export const Bone = ({ className = "" }: { className?: string }) => (
  <div className={`animate-pulse rounded-md bg-surface-2 ${className}`} />
);

export function NoteRowSkeleton() {
  return (
    <div className="flex min-h-[76px] flex-col justify-center gap-2 px-4 py-3">
      <Bone className="h-4 w-2/5" />
      <Bone className="h-3 w-4/5" />
    </div>
  );
}

export function NoteListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface" aria-busy="true" aria-label="Loading notes">
      {Array.from({ length: rows }, (_, i) => <NoteRowSkeleton key={i} />)}
    </div>
  );
}

export function FolderGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading folders">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex h-[112px] flex-col gap-3 rounded-xl border border-border bg-surface p-4">
          <Bone className="h-4 w-1/2" />
          <Bone className="h-1.5 w-full" />
          <Bone className="h-3 w-2/3" />
        </div>
      ))}
    </div>
  );
}
