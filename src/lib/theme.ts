"use client";
import { useSyncExternalStore } from "react";

/** User choice. "system" follows the OS; the other two pin it. */
export type ThemePref = "system" | "light" | "dark";
export const THEME_KEY = "ct-theme";

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
};

function read(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

function prefersDark(): boolean {
  try { return window.matchMedia("(prefers-color-scheme: dark)").matches; } catch { return false; }
}

/** Paint the choice onto <html> and keep the address-bar colour in step. */
export function applyTheme(pref: ThemePref) {
  const dark = pref === "dark" || (pref === "system" && prefersDark());
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  root.style.colorScheme = dark ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#0b0b0c" : "#f6f5f1");
}

export function setTheme(pref: ThemePref) {
  try {
    if (pref === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, pref);
  } catch {
    // Storage blocked: the choice still applies for this page view.
  }
  applyTheme(pref);
  notify();
}

/** Current preference. Server render and first paint agree because the inline script ran first. */
export function useThemePref(): ThemePref {
  return useSyncExternalStore(subscribe, read, () => "system" as ThemePref);
}

/** Whether dark is actually showing right now (resolves "system"). */
export function useIsDark(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", cb);
      const un = subscribe(cb);
      return () => { mq.removeEventListener("change", cb); un(); };
    },
    () => read() === "dark" || (read() === "system" && prefersDark()),
    () => false,
  );
}

/** Re-apply when the OS flips and the user is on "system". */
export function watchSystemTheme(): () => void {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => { if (read() === "system") applyTheme("system"); };
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
