interface BrandLogoProps {
  wordmarkClassName?: string;
  iconBoxClassName?: string;
}

export function BrandLogo({
  wordmarkClassName = 'text-[13px] font-medium tracking-[-0.01em] text-[#F1F2F4]',
  iconBoxClassName = 'border-[#252932] bg-[#14171D] text-[#F1F2F4]',
}: BrandLogoProps) {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <div
        className={`h-7 w-7 rounded-md border flex items-center justify-center shrink-0 ${iconBoxClassName}`}
      >
        <svg
          viewBox="0 0 20 20"
          className="h-4 w-4"
          fill="currentColor"
          aria-hidden="true"
        >
          <rect x="3.5" y="10" width="2.4" height="6" rx="0.6" opacity="0.65" />
          <rect x="8.8" y="4" width="2.4" height="12" rx="0.6" />
          <rect x="14.1" y="7" width="2.4" height="9" rx="0.6" opacity="0.82" />
        </svg>
      </div>
      <span className={wordmarkClassName}>Trade Journal</span>
    </div>
  );
}
