import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { loadShare } from "@/lib/queries";
import { ShareScreen } from "@/components/share/ShareScreen";
import { SharedNoteSkeleton } from "@/components/share/SharedNoteView";

type Props = { params: Promise<{ token: string }> };

/**
 * The title is the one thing worth putting in the tab — it is what the recipient was sent.
 * No description: a share link must not carry the writing into a preview card, and a dead
 * token must not say that it was ever alive.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const name = await subject(token);
  return {
    title: name ? `${name} · Content Tracker` : "Content Tracker",
    description: null,
    robots: { index: false, follow: false },
  };
}

async function subject(token: string): Promise<string | null> {
  try {
    const payload = await loadShare(token);
    if (!payload) return null;
    if (payload.kind === "folder") return payload.folder?.name ?? null;
    return payload.note?.title.trim() || "Untitled";
  } catch {
    // Metadata is never worth failing the page over.
    return null;
  }
}

/**
 * Nothing about a share may be baked into a prerender: a link can be revoked between one
 * visit and the next, and the token is only known at request time. The marker says so, and
 * the boundary gives the skeleton while the token arrives.
 */
async function Live() {
  await connection();
  return null;
}

async function Resolved({ params }: Props) {
  const { token } = await params;
  return <ShareScreen token={token} />;
}

export default function SharePage({ params }: Props) {
  return (
    <Suspense fallback={<SharedNoteSkeleton />}>
      <Live />
      <Resolved params={params} />
    </Suspense>
  );
}
