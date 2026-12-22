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
    <section className="no-print bg-white dark:bg-[#161B22] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      {/* Left: Prominent Dual Primary Action Buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center gap-3 rounded-lg bg-[#2962FF] hover:bg-[#1E53E5] text-white px-5 py-3 transition-colors text-left"
        >
          <div className="h-9 w-9 rounded-md bg-white/15 flex items-center justify-center shrink-0">
            <Upload className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">Upload Screenshot</div>
            <div className="text-[11px] text-white/85 mt-0.5">Auto-parse chart with AI</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenManual}
          className="inline-flex items-center gap-3 rounded-lg border border-[#089981]/50 bg-[#089981]/[0.06] hover:bg-[#089981]/[0.12] text-[#089981] px-5 py-3 transition-colors text-left"
        >
          <div className="h-9 w-9 rounded-md bg-[#089981]/10 flex items-center justify-center shrink-0">
            <PenLine className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">Manual Entry</div>
            <div className="text-[11px] opacity-85 mt-0.5">Type trade details directly</div>
          </div>
        </button>
      </div>

      {/* Right: Separated Daily Routine Pills */}
      <div className="flex flex-wrap items-center gap-2 lg:border-l lg:border-[#E0E3EB] lg:dark:border-[#2A2E39] lg:pl-4">
        {todayLog?.is_off_day && (
          <span className="rounded-md border border-[#D97706]/30 bg-[#FEF3C7] dark:bg-[#D97706]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
            Off-Day Logged
          </span>
        )}

        <button
          type="button"
          onClick={onOpenCheckIn}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#0F131A] hover:bg-[#F0F3FA] dark:hover:bg-[#1E222D] px-3 py-1.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] transition-colors"
        >
          <Sun className="h-3.5 w-3.5 text-[#089981]" />
          <span>Check-In</span>
        </button>

        <button
          type="button"
          onClick={onOpenOffDay}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#0F131A] hover:bg-[#F0F3FA] dark:hover:bg-[#1E222D] px-3 py-1.5 text-xs font-medium text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC] transition-colors"
        >
          <CalendarOff className="h-3.5 w-3.5" />
          <span>Off-Day</span>
        </button>

        <button
          type="button"
          onClick={onOpenShutdown}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#0F131A] hover:bg-[#F0F3FA] dark:hover:bg-[#1E222D] px-3 py-1.5 text-xs font-medium text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC] transition-colors"
        >
          <MoonStar className="h-3.5 w-3.5" />
          <span>End Day</span>
        </button>
      </div>
    </section>
  );
}
