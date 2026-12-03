"use client";

import { useEffect, useState } from "react";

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

  const shell = "flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-2 text-sm text-text-2";

  if (deferred) {
    return (
      <div className={shell} role="region" aria-label="Install app">
        <button
          type="button"
          onClick={install}
          className="min-h-11 rounded-lg bg-accent px-4 font-medium text-surface"
        >
          Install app
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install prompt"
          className="ml-auto flex h-11 w-11 items-center justify-center rounded-lg text-text-3"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
    );
  }

  return (
    <div className={shell} role="region" aria-label="Add to Home Screen">
      <span className="flex-1">
        Tap Share, then Add to Home Screen
      </span>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss install hint"
        className="flex h-11 w-11 items-center justify-center rounded-lg text-text-3"
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}

export default InstallPrompt;
