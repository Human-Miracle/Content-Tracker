"use client";
import { useEffect, useRef, useState } from "react";

/**
 * A text field that commits on Enter/blur and cancels on Escape. Used for inline folder
 * creation and renaming so we never need a modal.
 */
export function InlineInput({
  initial = "",
  placeholder,
  onCommit,
  onCancel,
  className = "",
  ariaLabel,
}: {
  initial?: string;
  placeholder?: string;
  onCommit: (value: string) => void | Promise<void>;
  onCancel: () => void;
  className?: string;
  ariaLabel: string;
}) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  const commit = () => {
    if (done.current) return;
    done.current = true;
    const v = value.trim();
    if (!v || v === initial.trim()) onCancel();
    else void onCommit(v);
  };

  return (
    <input
      ref={ref}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") { e.preventDefault(); commit(); }
        if (e.key === "Escape") { e.preventDefault(); done.current = true; onCancel(); }
      }}
      onBlur={commit}
      placeholder={placeholder}
      aria-label={ariaLabel}
      maxLength={90}
      enterKeyHint="done"
      autoComplete="off"
      className={`w-full rounded-lg border border-signal/60 bg-surface px-2.5 text-text outline-none! placeholder:text-text-3 ${className}`}
    />
  );
}
