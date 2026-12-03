/**
 * An authored empty state: a dashed frame that reads as a place something will go,
 * not as an error. Inherits the surrounding `accent-*` family for its mark.
 */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-[20px] border border-dashed border-border-strong bg-surface/40 px-6 py-10 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] border border-[var(--c-edge,var(--border))] bg-[var(--c-tint,var(--surface-2))] text-[var(--c,var(--text-2))]">
        {icon}
      </div>
      <p className="text-[17px] font-semibold tracking-[-0.01em] text-text">{title}</p>
      {body && <p className="mt-1.5 max-w-[34ch] text-[13px] leading-[1.5] text-text-2">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
