/**
 * The note wall's geometry, shared by the real cards and their skeletons so nothing
 * shifts on load. Columns follow the width of the list itself (`@container`), not the
 * window — the notes column on a folder page is narrower than the library's.
 */
export const NOTE_GRID = "grid grid-cols-1 gap-3 @[430px]:grid-cols-2 @[860px]:grid-cols-3";
