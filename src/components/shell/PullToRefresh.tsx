"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { judge, SLOP } from "./ptr-gesture";

/**
 * Pull down at the top of a list to refetch it.
 *
 * The app already sets `overscroll-behavior-y: none`, so the browser's own pull-to-refresh is
 * off and there is nothing to fight — but it also means a standalone install has no way to say
 * "fetch this again". This is that way.
 *
 * Touch only. A pointer has a keyboard and a reload; a thumb has this.
 */

/** Finger travel is damped, so the pull feels like it is pulling against something. */
const RESIST = 0.75;
/** Damped pixels needed to arm. ~83px of actual travel: deliberate, but not a whole screen. */
const TRIGGER = 58;
/** Past the trigger the pull eases towards this and stops, so it can't be dragged to the floor. */
const MAX = 108;
/** Long enough that a fast refresh still reads as one, rather than a flicker. */
const MIN_SPIN = 500;
const R = 9;
const CIRC = 2 * Math.PI * R;

type Phase = "idle" | "pulling" | "armed" | "refreshing";

function damp(raw: number): number {
  const d = raw * RESIST;
  if (d <= TRIGGER) return d;
  // Asymptotic past the trigger: more finger buys less and less travel.
  return TRIGGER + (MAX - TRIGGER) * (1 - Math.exp(-(d - TRIGGER) / (MAX - TRIGGER)));
}

/** The nearest ancestor that could scroll up instead — a rail, a sheet, an overflowing panel. */
function scrolledAncestor(start: EventTarget | null): boolean {
  let el = start instanceof Element ? start : null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.scrollTop > 0) {
      const oy = getComputedStyle(el).overflowY;
      if (oy === "auto" || oy === "scroll" || oy === "overlay") return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function PullToRefresh({
  onRefresh,
  content,
}: {
  onRefresh: () => Promise<void>;
  /** The page content, which travels with the finger so the pull feels like it has weight. */
  content?: () => HTMLElement | null;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const boxRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<Phase>("idle");
  const onRefreshRef = useRef(onRefresh);
  useEffect(() => { onRefreshRef.current = onRefresh; });

  const setPhaseBoth = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  /**
   * Position is written straight to the node rather than held in state: this runs on every
   * touchmove, and a React render per frame of a drag is a render too many.
   */
  const clearTimer = useRef(0);
  const paint = useCallback((pull: number, animate: boolean) => {
    const box = boxRef.current;
    if (!box) return;
    box.style.transition = animate ? "transform 260ms var(--ease), opacity 200ms var(--ease)" : "none";
    box.style.transform = `translate3d(-50%, ${pull}px, 0)`;
    box.style.opacity = String(Math.min(1, pull / 18));

    const el = content?.() ?? null;
    if (el) {
      el.style.transition = animate ? "transform 260ms var(--ease)" : "none";
      el.style.transform = `translate3d(0, ${pull}px, 0)`;
      // A transform makes an element the containing block for any fixed-position descendant,
      // so it is taken off again the moment the pull is over rather than left on the page.
      window.clearTimeout(clearTimer.current);
      if (pull === 0) {
        clearTimer.current = window.setTimeout(() => {
          el.style.transform = "";
          el.style.transition = "";
        }, animate ? 300 : 0);
      }
    }
    const arc = box.querySelector<SVGCircleElement>("[data-arc]");
    if (arc) {
      const progress = Math.min(1, pull / TRIGGER);
      arc.style.strokeDashoffset = String(CIRC * (1 - progress * 0.92));
      arc.style.transform = `rotate(${progress * 200 - 90}deg)`;
    }
  }, [content]);

  useEffect(() => {
    if (!window.matchMedia("(pointer: coarse)").matches) return;

    let startY = 0;
    let startX = 0;
    let engaged = false;
    let decided = false;
    let pull = 0;

    const atTop = () => (window.scrollY || document.documentElement.scrollTop || 0) <= 0;

    const reset = () => {
      engaged = false;
      decided = false;
      pull = 0;
    };

    const onStart = (e: TouchEvent) => {
      if (phaseRef.current === "refreshing" || e.touches.length !== 1) return;
      // An open dialog locks the page; pulling the page behind it would be nonsense.
      if (document.body.style.overflow === "hidden") return;
      if (!atTop() || scrolledAncestor(e.target)) return;
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      decided = false;
      engaged = true;
    };

    const onMove = (e: TouchEvent) => {
      if (!engaged || e.touches.length !== 1) return;
      const dy = e.touches[0].clientY - startY;
      const dx = e.touches[0].clientX - startX;

      if (!decided) {
        const verdict = judge(dx, dy);
        // Sideways, diagonal or upward: let it go to the page untouched.
        if (verdict === "drop") { reset(); return; }
        // Still inside the slop, where direction means nothing yet. Keep watching.
        if (verdict === "wait") return;
        decided = true;
        setPhaseBoth("pulling");
      }

      if (dy <= 0 || !atTop()) {
        // Scrolled back up mid-gesture: let go of the indicator and hand the page back.
        pull = 0;
        paint(0, true);
        setPhaseBoth("idle");
        reset();
        return;
      }

      // Only now, once this is certainly a pull, do we take the gesture off the page.
      if (e.cancelable) e.preventDefault();
      pull = damp(dy - SLOP);
      paint(pull, false);
      setPhaseBoth(pull >= TRIGGER ? "armed" : "pulling");
    };

    const onEnd = () => {
      if (!engaged || !decided) { reset(); return; }
      const fire = pull >= TRIGGER;
      reset();
      if (!fire) {
        paint(0, true);
        setPhaseBoth("idle");
        return;
      }
      setPhaseBoth("refreshing");
      paint(TRIGGER, true);
      const started = Date.now();
      void onRefreshRef.current()
        .catch(() => {})
        .finally(() => {
          const wait = Math.max(0, MIN_SPIN - (Date.now() - started));
          window.setTimeout(() => {
            paint(0, true);
            setPhaseBoth("idle");
          }, wait);
        });
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd, { passive: true });
    window.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [paint, setPhaseBoth]);

  useEffect(() => () => window.clearTimeout(clearTimer.current), []);

  return (
    <div
      ref={boxRef}
      aria-hidden={phase === "idle"}
      // -46px parks it just above the safe area, out of sight until it is pulled into view.
      className="pointer-events-none fixed left-1/2 top-[calc(var(--safe-t)-46px)] z-40 opacity-0"
      style={{ transform: "translate3d(-50%, 0, 0)" }}
    >
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface shadow-[var(--shadow-md)] ${
          phase === "armed" ? "ptr-armed" : ""
        }`}
      >
        <svg viewBox="0 0 24 24" className={`h-5 w-5 ${phase === "refreshing" ? "ptr-spin" : ""}`} aria-hidden>
          <circle cx="12" cy="12" r={R} fill="none" stroke="var(--border)" strokeWidth="2" />
          <circle
            data-arc
            cx="12"
            cy="12"
            r={R}
            fill="none"
            stroke="var(--signal)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC}
            style={{ transformOrigin: "12px 12px" }}
          />
        </svg>
      </div>
      {/* Announced, not drawn: the spinner is the sighted cue, this is the spoken one. */}
      <p role="status" aria-live="polite" className="sr-only">
        {phase === "refreshing" ? "Refreshing" : phase === "armed" ? "Release to refresh" : ""}
      </p>
    </div>
  );
}

export default PullToRefresh;
