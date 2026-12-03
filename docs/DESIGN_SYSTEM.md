# Content Tracker — design system

The bar is a site that could be shown on Awwwards: a distinct point of view, confident
typography, real colour, considered motion, and a phone experience that feels native.
Nothing generic, nothing that looks like an untouched component library.

## Identity

A creator's studio. **The library is vivid** — folders are series, and each series owns a
colour, so the shelf is scannable at a glance. **The editor is calm** — when writing, colour
and chrome recede and the page is paper. Never let decoration interrupt typing.

Light is warm paper. Dark is studio near-black. Both are hand-authored in
`src/app/globals.css` — dark is not an inversion, and every surface must be checked in both.

## Tokens (never hard-code a colour)

Tailwind classes map to the CSS variables:

| Purpose | Classes |
|---|---|
| Page / card / raised / pressed | `bg-bg` `bg-surface` `bg-surface-2` `bg-surface-3` |
| Hairlines | `border-border`, `border-border-strong` |
| Text: primary / secondary / muted | `text-text` `text-text-2` `text-text-3` |
| Primary action (柿 kaki wash, ink label) | `bg-accent` `text-on-accent` `hover:bg-accent-hover` |
| The one colour — links, active tab, anything live | `text-signal` `bg-signal-soft` `border-signal` `hover:text-signal-hover` |
| State | `text-done` `bg-done-soft` `text-warn` `text-danger` |
| Shadows | `shadow-[var(--shadow-sm)]` `-md` `-lg` |

### Folder colour

The palette is Japanese pastel: 生成り washi paper under 墨 sumi type, with the folder
families named for traditional colours. **No purple and no green anywhere** — the range runs
blues (藍 ai, 空 sora, 水 mizu), warm earths (砂 suna, 山吹 yamabuki, 柿 kaki) and pinks
(紅梅 kōbai, 桜 sakura), plus 鼠 nezumi grey. Done state is indigo, not the usual green.
Pastels are fills, never type: a solid action is a pastel wash with an ink label, and
`text-signal` is the deep persimmon, not the pastel one. Never use `bg-accent` as a tint.

Every text/background pair in the shipped UI clears WCAG AA (4.5:1) in both themes. Each
family's tint has to carry three things: its own ink, body type, and muted `text-3` — that
last one is what sets how pale a tint must be. Check any colour you change against all
three, on the surfaces it actually lands on.

`src/lib/accent.ts` assigns each folder one of eight families (stable from its id, or the
`folder.color` the user picked). Put `accentClass(accentOf(folder))` on a wrapper, then use
the three bound variables inside it:

- `bg-[var(--c-tint)]` — the filled block
- `text-[var(--c)]` / `bg-[var(--c)]` — the ink
- `border-[var(--c-edge)]` — the hairline on a tint

Unfiled notes resolve to `slate`. A note shown outside its folder should still carry its
folder's colour — that is how the board stays readable.

## Typography

System stack, used with intent. Exact classes:

| Role | Classes |
|---|---|
| Page title | `text-[28px] sm:text-[34px] font-bold tracking-[-0.02em] leading-[1.1]` |
| Section heading | `text-[17px] font-semibold tracking-[-0.01em]` — sentence case, **not** tiny uppercase |
| Card title | `text-[15px] font-semibold tracking-[-0.01em]` |
| Body / UI | `text-[14px]` |
| Meta | `text-[12px] text-text-3` |
| Micro label | `text-[10px] font-semibold uppercase tracking-[0.08em] text-text-3` — only inside dense components |
| Note body (editor) | `font-serif` — the writing surface keeps the serif |

Numbers that change use `tabular-nums`. Titles that can overflow use `truncate`.

## Shape, spacing, motion

- Radii: cards `rounded-[20px]`, inner blocks `rounded-[16px]`, inputs `rounded-xl`, anything pill `rounded-full`.
- Page gutter `px-4 sm:px-6`, content max width `max-w-5xl` (library/board) and `max-w-[680px]` (editor measure).
- Section rhythm: `mt-8` between major sections, `mb-3` under a heading.
- Shadows are almost absent; separation comes from the hairline and the surface step.
- Motion: 150ms for colour, 200–260ms for movement, always `ease-[var(--ease)]`.
  `.lift` gives a card a pointer-only hover lift. `.rise` is a one-shot entrance.
  Honour `prefers-reduced-motion` — globals.css already does.

## Components to reuse (`src/components/ui/`)

- `Card`, `cardBase`, `TintPanel`, `DashedTile` — `Card.tsx`
- `Chip`, `FilterRow`, `FilterPill` — `Chip.tsx`
- `IconButton`, `TextButton` — `IconButton.tsx`
- `ProgressBar`, `ProgressRing` — `Progress.tsx`
- `SegmentedControl` — `SegmentedControl.tsx`

Extend these rather than inventing a parallel set. If something is missing and more than one
screen needs it, add it here and say so in your report.

## Mobile

Phone first; the desktop layout is the phone layout given more room.

- Touch targets ≥ 44px. `IconButton size="sm"` already bleeds its hit area.
- Respect the safe area: `pb-[var(--safe-b)]`, `pt-[var(--safe-t)]`.
- No horizontal page scroll at **320px**. Long filter rows scroll inside themselves (`FilterRow`).
- Prefer a bottom sheet to a centred modal on a phone.
- Don't hide a label purely to save width — if it won't fit, change the layout.

## Dark mode

- Check every screen in both. Tint blocks, borders and shadows all behave differently.
- Lean on surface steps rather than shadows in dark.
- Never use `/10`-style white overlays for depth; use `bg-surface-2` / `bg-surface-3`.
- The theme is controlled by `data-theme` on `<html>`; `src/lib/theme.ts` has the store
  (`useThemePref`, `setTheme`, `useIsDark`). An inline script sets it before first paint —
  do not add a competing theme mechanism.

## Don'ts

- No new colour values; no `text-gray-500`, no `bg-white`, no `#hex` in a component.
- No pure-black or pure-white surfaces.
- No spinners for autosave; no modal while typing.
- No layout shift when a value updates — reserve the space.
