"use client";

import { useEffect, useState } from "react";
import { IconButton } from "@/components/ui/IconButton";
import { IconClose } from "@/components/shell/icons";

const DISMISS_KEY = "ct-install-dismissed";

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
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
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

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIOSHint, setShowIOSHint] = useState(false);
  const [dismissed, setDismissed] = useState(true); // hidden until checked, avoids flashing

  useEffect(() => {
    if (isStandalone()) return;
    // Browser-only checks must run after hydration, hence setState in the effect.
    /* eslint-disable react-hooks/set-state-in-effect */
    setDismissed(readDismissed());
    setShowIOSHint(isIOSSafari());
    /* eslint-enable react-hooks/set-state-in-effect */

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
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (dismissed || (!deferred && !showIOSHint)) return null;

  const dismiss = () => {
    writeDismissed();
    setDismissed(true);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice.catch(() => undefined);
    setDeferred(null);
  };

  const shell =
    "flex items-center gap-3 rounded-[20px] border border-border bg-surface p-3 pl-3.5 shadow-[var(--shadow-sm)]";
  const mark = (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-accent text-on-accent">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
        <path d="M6 8h12M6 12h8M6 16h10" />
      </svg>
    </span>
  );
  const close = (label: string) => (
    <IconButton label={label} size="sm" onClick={dismiss}>
      <IconClose className="h-4 w-4" />
    </IconButton>
  );

  if (deferred) {
    return (
      <div className={shell} role="region" aria-label="Install app">
        {mark}
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold tracking-[-0.01em] text-text">Install Content tracker</p>
          <p className="text-[12px] text-text-3">Opens full screen, works offline.</p>
        </div>
        <button
          type="button"
          onClick={install}
          className="h-9 shrink-0 rounded-full bg-accent px-4 text-[13px] font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-hover"
        >
          Install
        </button>
        {close("Dismiss install prompt")}
      </div>
    );
  }

  return (
    <div className={shell} role="region" aria-label="Add to Home Screen">
      {mark}
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold tracking-[-0.01em] text-text">Add to Home Screen</p>
        <p className="text-[12px] text-text-3">Tap Share, then Add to Home Screen.</p>
      </div>
      {close("Dismiss install hint")}
    </div>
  );
}

export default InstallPrompt;
