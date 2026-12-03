"use client";

import { useEffect, useState } from "react";
import { IconButton } from "@/components/ui/IconButton";
import { IconClose } from "@/components/shell/icons";
import { Mark } from "@/components/shell/Mark";

const DISMISS_KEY = "ct-install-dismissed";
/** A beat after first paint, so the prompt never competes with the page arriving. */
const APPEAR_DELAY = 1400;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function isStandalone(): boolean {
  if (window.matchMedia("(display-mode: standalone)").matches) return true;
  return (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function isIOSSafari(): boolean {
  const ua = navigator.userAgent;
  // An iPad on iPadOS 13+ reports a desktop Macintosh UA, so the iPad token alone misses it.
  // A Mac that reports touch points is one: real Macs report 0.
  const platform = (navigator as Navigator & { platform?: string }).platform ?? ua;
  const isIPadOS = /Mac/i.test(platform) && navigator.maxTouchPoints > 1;
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || isIPadOS;
  // Chrome, Firefox and Edge on iOS carry their own tokens; only Safari should see the hint.
  const isOtherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return isIOS && !isOtherBrowser;
}

function readDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function writeDismissed() {
  try {
    localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // Storage unavailable (private mode, blocked): dismissal lasts for this page view only.
  }
}

/**
 * The install offer, as a card that rises from the bottom of the screen on the first visit.
 *
 * It sits above the phone's tab bar and clears of its own accord once dismissed or installed.
 * Nothing is shown in a browser that can neither install nor be told how — an undismissable
 * banner that leads nowhere is worse than no banner.
 */
export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIOSHint, setShowIOSHint] = useState(false);
  const [dismissed, setDismissed] = useState(true); // hidden until checked, avoids flashing
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;
    // Browser-only checks must run after hydration, hence setState in the effect.
    /* eslint-disable react-hooks/set-state-in-effect */
    setDismissed(readDismissed());
    setShowIOSHint(isIOSSafari());
    /* eslint-enable react-hooks/set-state-in-effect */

    const timer = window.setTimeout(() => setReady(true), APPEAR_DELAY);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setShowIOSHint(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!ready || dismissed || (!deferred && !showIOSHint)) return null;

  const dismiss = () => {
    writeDismissed();
    setDismissed(true);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice.catch(() => undefined);
    setDeferred(null);
    // Declining in the browser's own dialog is an answer: don't ask again.
    if (choice?.outcome === "dismissed") dismiss();
  };

  const title = deferred ? "Install Content tracker" : "Add to Home Screen";
  const body = deferred
    ? "Opens full screen and works offline."
    : "Tap Share, then Add to Home Screen.";

  return (
    <div
      // Clears the tab bar on a phone; from md up it centres over the content pane, not the sidebar.
      className="pointer-events-none fixed inset-x-0 bottom-[calc(80px+max(12px,var(--safe-b)))] z-40 flex justify-center px-4 md:bottom-6 md:left-[17rem]"
      role="region"
      aria-label={title}
    >
      <div className="sheet-up pointer-events-auto flex w-full max-w-[440px] items-center gap-3 rounded-[20px] border border-border bg-surface p-3 pl-3.5 shadow-[var(--shadow-lg)] backdrop-blur-xl">
        <Mark className="h-10 w-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold tracking-[-0.01em] text-text">{title}</p>
          <p className="text-[12px] leading-[1.35] text-text-3">{body}</p>
        </div>
        {deferred && (
          <button
            type="button"
            onClick={install}
            className="h-9 shrink-0 rounded-full bg-accent px-4 text-[13px] font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-hover"
          >
            Install
          </button>
        )}
        <IconButton label="Not now" size="sm" onClick={dismiss}>
          <IconClose className="h-4 w-4" />
        </IconButton>
      </div>
    </div>
  );
}

export default InstallPrompt;
