import { Suspense } from "react";
import { NoteScreen, NoteScreenSkeleton } from "@/components/editor/NoteScreen";

export default function NotePage() {
  return (
    <Suspense fallback={<NoteScreenSkeleton />}>
      <NoteScreen />
    </Suspense>
  );
}
