"use client";
/**
 * The reader's display name as an external store.
 *
 * It lives in localStorage, which the server cannot see, so the name has to arrive after
 * hydration rather than during it — `useSyncExternalStore` with an empty server snapshot
 * does exactly that, and keeps two screens in the same tab agreeing on who is reading.
 */
import { useCallback, useSyncExternalStore } from "react";
import { readerName, setReaderName } from "@/lib/share-client";

const listeners = new Set<() => void>();
let cached: string | null = null;

function snapshot(): string {
  if (cached === null) cached = readerName();
  return cached;
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useReaderName(): [string, (n: string) => void] {
  const name = useSyncExternalStore(subscribe, snapshot, () => "");
  const set = useCallback((n: string) => {
    setReaderName(n);
    cached = n.trim().slice(0, 60);
    for (const l of listeners) l();
  }, []);
  return [name, set];
}
