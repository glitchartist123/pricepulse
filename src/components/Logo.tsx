export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative grid h-9 w-9 place-items-center rounded-full border border-line bg-card">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M2 13h4l2.5-7 3.5 13 3-9 2 3h5"
            stroke="#494E37"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="font-serif text-[19px] leading-none tracking-tight">
          Price<span className="text-forest">Pulse</span>
        </span>
      )}
    </span>
  );
}
