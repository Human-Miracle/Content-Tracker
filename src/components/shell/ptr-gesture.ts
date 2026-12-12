/**
 * Which way is a touch gesture heading?
 *
 * The first millimetre of a real thumb is noise. At dx:1 dy:0 — a perfectly ordinary first
 * frame of a downward pull on a 120Hz screen — a naive `|dx| > |dy|` test reads "sideways"
 * and throws the gesture away before it has begun. So nothing is decided until the finger
 * has travelled far enough for the direction to mean something.
 */
export type Verdict =
  /** Too small to call. Do nothing, keep watching, and leave the event to the page. */
  | "wait"
  /** A deliberate downward drag. Take the gesture. */
  | "pull"
  /** Sideways, diagonal or upward. Hand it back to the page and stop watching. */
  | "drop";

/** Travel, in CSS pixels, before a direction is worth reading. */
export const SLOP = 6;

export function judge(dx: number, dy: number, slop: number = SLOP): Verdict {
  if (Math.abs(dx) < slop && Math.abs(dy) < slop) return "wait";
  // Strictly greater: an exact diagonal is not a pull, and belongs to the page.
  if (dy >= slop && dy > Math.abs(dx)) return "pull";
  return "drop";
}
