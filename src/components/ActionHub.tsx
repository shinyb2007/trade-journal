import { CalendarOff, MoonStar, PenLine, Sun, Upload } from 'lucide-react';
import type { DailyLog } from '../types/trade';

interface ActionHubProps {
  todayLog: DailyLog | null;
  onOpenUpload: () => void;
  onOpenManual: () => void;
  onOpenCheckIn: () => void;
  onOpenOffDay: () => void;
  onOpenShutdown: () => void;
}

export function ActionHub({
  todayLog,
  onOpenUpload,
  onOpenManual,
  onOpenCheckIn,
  onOpenOffDay,
  onOpenShutdown,
}: ActionHubProps) {
  return (
    <section className="no-print bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      {/* Left: Prominent Dual Primary Action Buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center gap-3 rounded-xl bg-[#2962FF] hover:bg-[#1E53E5] text-white px-5 py-3 transition-colors text-left"
        >
          <div className="h-9 w-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
            <Upload className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">Upload Screenshot</div>
            <div className="text-[11px] text-white/80 mt-0.5">Auto-parse chart with AI</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenManual}
          className="inline-flex items-center gap-3 rounded-xl border border-[#089981]/50 dark:border-[#26A69A]/50 bg-[#089981]/10 dark:bg-[#26A69A]/10 hover:bg-[#089981]/15 dark:hover:bg-[#26A69A]/20 text-[#089981] dark:text-[#26A69A] px-5 py-3 transition-colors text-left"
        >
          <div className="h-9 w-9 rounded-lg bg-[#089981]/15 dark:bg-[#26A69A]/15 flex items-center justify-center shrink-0">
            <PenLine className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">Manual Entry</div>
            <div className="text-[11px] opacity-80 mt-0.5">Type trade details directly</div>
          </div>
        </button>
      </div>

      {/* Right: Separated Daily Routine Pills */}
      <div className="flex flex-wrap items-center gap-2 lg:border-l lg:border-[#E0E3EB] lg:dark:border-[#2A2E39] lg:pl-4">
        {todayLog?.is_off_day && (
          <span className="rounded-md border border-[#2962FF]/30 bg-[#E3ECFF] dark:bg-[#2962FF]/20 px-2.5 py-1.5 text-[11px] font-medium text-[#2962FF] dark:text-[#5B8DEF]">
            Off-Day Logged
          </span>
        )}

        <button
          type="button"
          onClick={onOpenCheckIn}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] hover:bg-[#F0F3FA] dark:hover:bg-[#2A2E39] px-3 py-1.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] transition-colors"
        >
          <Sun className="h-3.5 w-3.5 text-[#089981] dark:text-[#26A69A]" />
          <span>Check-In</span>
        </button>

        <button
          type="button"
          onClick={onOpenOffDay}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] hover:bg-[#F0F3FA] dark:hover:bg-[#2A2E39] px-3 py-1.5 text-xs font-medium text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] transition-colors"
        >
          <CalendarOff className="h-3.5 w-3.5" />
          <span>Off-Day</span>
        </button>

        <button
          type="button"
          onClick={onOpenShutdown}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] hover:bg-[#F0F3FA] dark:hover:bg-[#2A2E39] px-3 py-1.5 text-xs font-medium text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] transition-colors"
        >
          <MoonStar className="h-3.5 w-3.5" />
          <span>End Day</span>
        </button>
      </div>
    </section>
  );
}
