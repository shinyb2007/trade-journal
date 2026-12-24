import { useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface InfoHintProps {
  shows: string;
  doesnt: string;
}

export function InfoHint({ shows, doesnt }: InfoHintProps) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="What this metric means"
        className="text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white transition-colors focus:outline-none"
      >
        <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
      </button>

      {open && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-60 z-50 rounded-lg border border-[#E5E7EB] dark:border-white/10 bg-white dark:bg-[#181A20] p-2.5 text-[11px] leading-relaxed shadow-lg pointer-events-none">
          <p className="text-[#111827] dark:text-[#F4F4F5]">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">Shows: </span>
            {shows}
          </p>
          <p className="mt-1 text-[#6B7280] dark:text-[#9CA3AF]">
            <span className="font-semibold text-[#111827] dark:text-[#D1D4DC]">Doesn&apos;t: </span>
            {doesnt}
          </p>
        </div>
      )}
    </div>
  );
}
