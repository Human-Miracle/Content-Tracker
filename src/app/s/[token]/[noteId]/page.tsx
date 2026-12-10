import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getShareByToken, loadSharedNote } from "@/lib/queries";
import { SharedNoteScreen } from "@/components/share/ShareScreen";
import { SharedNoteSkeleton } from "@/components/share/SharedNoteView";

type Props = { params: Promise<{ token: string; noteId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token, noteId } = await params;
  let title: string | null = null;
  try {
    const share = await getShareByToken(token);
    const payload = share ? await loadSharedNote(share, noteId) : null;
    // A note the token doesn't reach is indistinguishable from one that never existed.
    if (payload?.note) title = payload.note.title.trim() || "Untitled";
  } catch {
    title = null;
  }
  return {
    title: title ? `${title} · Content Tracker` : "Content Tracker",
    description: null,
    robots: { index: false, follow: false },
  };
}

/** Per request, always: see the note on the parent route. */
async function Live() {
  await connection();
  return null;
}

async function Resolved({ params }: Props) {
  const { token, noteId } = await params;
  return <SharedNoteScreen token={token} noteId={noteId} />;
}

export default function SharedNotePage({ params }: Props) {
  return (
    <Suspense fallback={<SharedNoteSkeleton />}>
      <Live />
      <Resolved params={params} />
    </Suspense>
  );
}
