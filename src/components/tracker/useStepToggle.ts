"use client";
import { useCallback, useEffect, useState } from "react";
import type { StepState } from "@/lib/api-types";
import { setStep } from "@/lib/client";
import { PLATFORMS, PRODUCTION_STEPS, type StepKey } from "@/lib/platforms";

/** Optimistic step toggling with rollback. Overrides drop once server data catches up. */
export function useStepToggle(noteId: string) {
  // value = optimistic state, base = server state it was applied on top of; stale once server moves.
  const [over, setOver] = useState<Partial<Record<StepKey, { value: boolean; base: boolean }>>>({});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!failed) return;
    const t = setTimeout(() => setFailed(false), 3000);
    return () => clearTimeout(t);
  }, [failed]);

  const isDone = useCallback((s: StepState) => {
    const o = over[s.key];
    return o && o.base === s.done ? o.value : s.done;
  }, [over]);

  const toggle = useCallback(
    async (s: StepState) => {
      const next = !isDone(s);
      setOver((o) => ({ ...o, [s.key]: { value: next, base: s.done } }));
      try {
        await setStep(noteId, s.key, next);
      } catch {
        setOver((o) => { const n = { ...o }; delete n[s.key]; return n; });
        setFailed(true);
      }
    },
    [noteId, isDone],
  );

  return { isDone, toggle, failed };
}

export function stepLabel(key: string): { label: string; short: string; group: "production" | "publish" } {
  const prod = PRODUCTION_STEPS.find((s) => s.key === key);
  if (prod) return { label: prod.label, short: prod.label, group: "production" };
  const p = PLATFORMS.find((x) => `posted_${x.key}` === key);
  return { label: p?.label ?? key, short: p?.short ?? key, group: "publish" };
}

export const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";
