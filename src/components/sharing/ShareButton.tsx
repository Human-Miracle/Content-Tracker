"use client";
import { useState } from "react";
import type { ShareKind } from "@/lib/api-types";
import { useShareFor } from "@/lib/client";
import { IconButton } from "@/components/ui/IconButton";
import { IconShare } from "./icons";
import { ShareSheet } from "./ShareSheet";

/**
 * Header affordance: the share glyph, a dot when a link is already live, and the sheet it
 * opens. Bundled so the screens that host it only add one element to their layout.
 */
export function ShareButton({
  kind,
  id,
  title,
  className = "",
  dotRing = "ring-bg",
}: {
  kind: ShareKind;
  id: string;
  title: string;
  className?: string;
  /** The surface the button sits on, so the live-link dot keeps its halo honest on a tint. */
  dotRing?: string;
}) {
  const [open, setOpen] = useState(false);
  const { share } = useShareFor(kind, id);

  return (
    <>
      <IconButton
        label={share ? "Shared — manage link" : "Share"}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={className}
      >
        <span className="relative inline-flex">
          <IconShare className="h-5 w-5" />
          {/* The dot answers "is this already out there?" without costing a word of width. */}
          {share && (
            <span
              aria-hidden
              className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-signal ring-2 ${dotRing}`}
            />
          )}
        </span>
      </IconButton>
      <ShareSheet kind={kind} id={id} title={title} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
