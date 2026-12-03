"use client";
import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";
import { mutate } from "swr";
import { createFolder, createNote } from "@/lib/client";
import { splitEmoji } from "@/components/library/format";

/** Create a note and open it. Primes the note cache so the editor opens instantly. */
export function useNewNote() {
  const router = useRouter();
  const busy = useRef(false);
  return useCallback(
    async (folderId?: string | null) => {
      if (busy.current) return;
      busy.current = true;
      try {
        const n = await createNote({ folderId: folderId ?? null, type: "script" });
        await mutate(`/api/notes/${n.id}`, n, false);
        router.push(`/notes/${n.id}`);
      } finally {
        busy.current = false;
      }
    },
    [router],
  );
}

/** Accepts "🎬 Reels" and stores the emoji separately. */
export function createFolderFromInput(raw: string) {
  const { emoji, name } = splitEmoji(raw);
  return createFolder(name, emoji ?? undefined);
}

/** Drop cached page HTML from the service worker cache so nothing signed-in survives a lock. */
async function purgeCachedPages() {
  try {
    for (const name of await caches.keys()) {
      if (!name.startsWith("ct-shell-")) continue;
      const cache = await caches.open(name);
      for (const req of await cache.keys()) {
        const path = new URL(req.url).pathname;
        if (path.startsWith("/_next/static/") || path.startsWith("/icons/") || path === "/offline.html") continue;
        await cache.delete(req);
      }
    }
  } catch {
    // Cache API unavailable: nothing to purge.
  }
}

/** Sign this device out: clear the cookie and cached pages, then hard-navigate so memory is dropped too. */
export async function lockApp() {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  await purgeCachedPages();
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = "/login";
}
