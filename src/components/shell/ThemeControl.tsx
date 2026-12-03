"use client";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { setTheme, useThemePref, type ThemePref } from "@/lib/theme";
import { IconMonitor, IconMoon, IconSun } from "./icons";

const OPTIONS: { value: ThemePref; label: string; icon: React.ReactNode }[] = [
  { value: "system", label: "System", icon: <IconMonitor className="h-4 w-4" /> },
  { value: "light", label: "Light", icon: <IconSun className="h-4 w-4" /> },
  { value: "dark", label: "Dark", icon: <IconMoon className="h-4 w-4" /> },
];

/** System / Light / Dark. The only theme switch in the app. */
export function ThemeControl({ className = "" }: { className?: string }) {
  const pref = useThemePref();
  return <SegmentedControl label="Appearance" options={OPTIONS} value={pref} onChange={setTheme} className={className} />;
}
