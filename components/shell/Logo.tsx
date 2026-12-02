export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="relative grid h-8 w-8 place-items-center rounded-[10px] bg-gradient-to-br from-[#ff6a4d] to-[#ff2d55] text-white shadow-lg shadow-accent/25">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12h4l2.5-6 4 13 2.5-7H21" />
        </svg>
      </span>
      <span className="text-[1.15rem] font-semibold tracking-[-0.03em]">
        World<span className="font-display text-[1.3rem] font-normal italic tracking-normal">Pulse</span>
      </span>
    </span>
  );
}
