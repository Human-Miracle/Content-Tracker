// Tiny inline icon set (stroke icons, 1.6px, currentColor). Keeps the bundle dependency-free.
type P = { className?: string };
const base = "shrink-0";
const S = ({ className = "h-5 w-5", children }: P & { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

export const IconSearch = (p: P) => <S {...p}><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></S>;
export const IconPlus = (p: P) => <S {...p}><path d="M12 5v14M5 12h14" /></S>;
export const IconCompose = (p: P) => <S {...p}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></S>;
export const IconLibrary = (p: P) => <S {...p}><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10l2 2.5h6.5A1.5 1.5 0 0 1 20 8v10.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z" /></S>;
export const IconTracker = (p: P) => <S {...p}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8 12.5l2.5 2.5L16 9.5" /></S>;
export const IconChevronLeft = (p: P) => <S {...p}><path d="M14.5 5.5L8 12l6.5 6.5" /></S>;
export const IconChevronRight = (p: P) => <S {...p}><path d="M9.5 5.5L16 12l-6.5 6.5" /></S>;
export const IconChevronDown = (p: P) => <S {...p}><path d="M6 9.5l6 6 6-6" /></S>;
export const IconMore = (p: P) => <S {...p}><circle cx="6" cy="12" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="18" cy="12" r="1" fill="currentColor" /></S>;
export const IconFolder = (p: P) => <S {...p}><path d="M4 6.5A1.5 1.5 0 0 1 5.5 5H9.5l2 2.5h7A1.5 1.5 0 0 1 20 9v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z" /></S>;
export const IconInbox = (p: P) => <S {...p}><path d="M4 13.5l2.2-7.4A1.5 1.5 0 0 1 7.6 5h8.8a1.5 1.5 0 0 1 1.4 1.1l2.2 7.4V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z" /><path d="M4 13.5h4.5l1 2h5l1-2H20" /></S>;
export const IconNote = (p: P) => <S {...p}><path d="M7 4h7l4 4v11.5a.5.5 0 0 1-.5.5h-10a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 7 4z" /><path d="M9 12h6M9 15.5h4" /></S>;
export const IconVideo = (p: P) => <S {...p}><rect x="3.5" y="6" width="12" height="12" rx="2" /><path d="M15.5 10.5l5-3v9l-5-3" /></S>;
export const IconCheck = (p: P) => <S {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></S>;
export const IconTrash = (p: P) => <S {...p}><path d="M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7" /></S>;
export const IconPencil = (p: P) => <S {...p}><path d="M5 19h3.5L18 9.5a2.5 2.5 0 0 0-3.5-3.5L5 15.5z" /></S>;
export const IconLock = (p: P) => <S {...p}><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></S>;
export const IconClose = (p: P) => <S {...p}><path d="M6 6l12 12M18 6L6 18" /></S>;
export const IconSun = (p: P) => <S {...p}><circle cx="12" cy="12" r="3.8" /><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M18 6l-1.4 1.4M7.4 16.6L6 18" /></S>;
export const IconMoon = (p: P) => <S {...p}><path d="M19.5 14.2A7.8 7.8 0 0 1 9.8 4.5a7.8 7.8 0 1 0 9.7 9.7z" /></S>;
export const IconMonitor = (p: P) => <S {...p}><rect x="3.5" y="5" width="17" height="11.5" rx="2" /><path d="M9 20h6M12 16.5V20" /></S>;
export const IconSliders = (p: P) => <S {...p}><path d="M5 7h8M17 7h2M5 17h2M11 17h8" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></S>;
export const IconReturn = (p: P) => <S {...p}><path d="M19 6v6a2 2 0 0 1-2 2H6" /><path d="M10 9.5L5.5 14l4.5 4.5" /></S>;
export const IconShare = (p: P) => <S {...p}><path d="M12 15.5V4M12 4L8.5 7.5M12 4l3.5 3.5" /><path d="M5.5 12v6.5A1.5 1.5 0 0 0 7 20h10a1.5 1.5 0 0 0 1.5-1.5V12" /></S>;
export const IconLink = (p: P) => <S {...p}><path d="M10 14a4 4 0 0 0 5.66 0l2.5-2.5a4 4 0 1 0-5.66-5.66l-1.1 1.1" /><path d="M14 10a4 4 0 0 0-5.66 0l-2.5 2.5a4 4 0 1 0 5.66 5.66l1.1-1.1" /></S>;
export const IconCopy = (p: P) => <S {...p}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" /></S>;
export const IconComment = (p: P) => <S {...p}><path d="M20 12.5a7 7 0 0 1-7 7H8l-4 2.5v-4.3A7 7 0 0 1 11 4.5h2a7 7 0 0 1 7 7z" /></S>;
export const IconEye = (p: P) => <S {...p}><path d="M2.8 12S6 6.5 12 6.5 21.2 12 21.2 12 18 17.5 12 17.5 2.8 12 2.8 12z" /><circle cx="12" cy="12" r="2.8" /></S>;
export const IconHighlight = (p: P) => <S {...p}><path d="M4 20h6" /><path d="M8.5 16.5l-2.5.6.6-2.5L15 6.2a1.8 1.8 0 0 1 2.5 2.5z" /></S>;
