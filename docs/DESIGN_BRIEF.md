# Design brief — "clean, top-notch, never interrupts writing"

Principles
1. **Writing is sacred.** The editor is full-bleed, generous line-height, serif body, large title. No toolbars shouting, no modals while typing, no spinners on autosave. Save silently (debounce ~600ms) and show a tiny, quiet "Saved" tick at most.
2. **Tracker stays out of the way.** In a note it's a slim collapsible strip/sheet (default collapsed to a one-line progress summary). Toggling a step is ONE tap, optimistic, no confirmation, no page reload.
3. **Mobile first**, then desktop. Touch targets >= 44px. Bottom-safe-area aware. Desktop: 2-pane (sidebar tree + content); phone: stacked screens with a bottom tab bar (Library / Tracker).
4. **Speed.** Optimistic updates, SWR cache, skeletons not spinners, no layout shift.
5. Use tokens in `src/app/globals.css` (Tailwind classes: bg-bg, bg-surface, text-text-2, border-border, text-accent, bg-done-soft…). Dark mode comes free. Rounded-xl, hairline borders, almost no shadows, subtle motion (150ms).
6. Platform chips use the short labels from `src/lib/platforms.ts`; done = filled `done` colour, pending = outline.
7. Accessibility: real buttons, aria-labels, keyboard shortcuts on desktop (Cmd/Ctrl+K search, Cmd/Ctrl+N new note).
