/**
 * The maker's line. Quiet by design: it sits at the foot of every screen without ever
 * competing with the page, so it reads as a signature rather than a banner.
 */
export function PoweredBy({ className = "" }: { className?: string }) {
  return (
    <p className={`text-center text-[11px] leading-none tracking-[0.02em] text-text-3 ${className}`}>
      Powered by <span className="font-semibold text-text-2">Pursion</span>
    </p>
  );
}

export default PoweredBy;
