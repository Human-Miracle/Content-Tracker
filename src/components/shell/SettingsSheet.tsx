"use client";
import { lockApp } from "./actions";
import { IconLock } from "./icons";
import { Sheet } from "./Sheet";
import { ThemeControl } from "./ThemeControl";

/** Phone-reachable home for the theme control and Lock. */
export function SettingsSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet label="Settings" onClose={onClose}>
      <h2 className="text-[17px] font-semibold tracking-[-0.01em]">Appearance</h2>
      <p className="mb-3 mt-0.5 text-[12px] text-text-3">System follows your device, switching with it automatically.</p>
      <ThemeControl />
      <button
        type="button"
        onClick={() => void lockApp()}
        className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-border text-[14px] font-medium text-text-2 transition-colors duration-150 hover:bg-surface-2 hover:text-text"
      >
        <IconLock className="h-4 w-4" />
        Lock this device
      </button>
    </Sheet>
  );
}
