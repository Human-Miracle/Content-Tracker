import { Suspense } from "react";
import { FolderView } from "@/components/library/FolderView";
import { NoteListSkeleton } from "@/components/library/Skeletons";

export default function FolderPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-5xl px-4 pt-24 sm:px-6">
          <NoteListSkeleton />
        </div>
      }
    >
      <FolderView />
    </Suspense>
  );
}
