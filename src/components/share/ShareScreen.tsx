"use client";
/**
 * The two entry points a visitor can land on. Both resolve one token and nothing more:
 * whatever the token does not cover comes back as the same dead-link screen, so the page
 * can never be used to find out what exists.
 */
import { useSharePayload, useSharedNote } from "@/lib/share-client";
import { Unavailable } from "./chrome";
import { SharedFolderIndex } from "./SharedFolderIndex";
import { SharedNoteSkeleton, SharedNoteView } from "./SharedNoteView";

/** `/s/[token]` — a shared note, or the index of a shared folder. */
export function ShareScreen({ token }: { token: string }) {
  const { data, error } = useSharePayload(token);

  if (error) return <Unavailable />;
  if (!data) return <SharedNoteSkeleton />;

  if (data.kind === "folder" && data.folder) {
    return <SharedFolderIndex token={token} folder={data.folder} notes={data.notes ?? []} />;
  }
  if (data.note) {
    return (
      <SharedNoteView token={token} note={data.note} folder={data.folder} allowComments={data.allowComments} />
    );
  }
  return <Unavailable />;
}

/** `/s/[token]/[noteId]` — one note from inside a shared folder. */
export function SharedNoteScreen({ token, noteId }: { token: string; noteId: string }) {
  const { data, error } = useSharedNote(token, noteId);

  if (error) return <Unavailable />;
  if (!data) return <SharedNoteSkeleton />;
  if (!data.note) return <Unavailable />;

  return (
    <SharedNoteView
      token={token}
      note={data.note}
      folder={data.folder}
      allowComments={data.allowComments}
      backHref={`/s/${token}`}
    />
  );
}
