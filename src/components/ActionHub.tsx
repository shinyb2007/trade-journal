import { CalendarOff, Moon, SquarePen, Sun, UploadCloud } from 'lucide-react';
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
    <section className="no-print bg-[#FFFFFF] dark:bg-[#141A22] border border-[#E5E7EB] dark:border-[#29313D] rounded-[11px] p-[18px] sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 lg:gap-5 transition-colors">
      {/* LEFT — Primary Trading Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex items-stretch gap-3">
        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center gap-3.5 rounded-[8px] bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] text-white px-4 py-3 min-h-[56px] lg:min-w-[232px] transition-colors text-left focus:outline-none"
        >
          <div className="h-9 w-9 rounded-[6px] bg-white/15 flex items-center justify-center shrink-0">
            <UploadCloud className="h-[17px] w-[17px] text-white" strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold leading-tight text-white">
              Upload Screenshot
            </div>
            <div className="text-[11.5px] text-white/80 mt-0.5 truncate">
              AI-powered chart extraction
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenManual}
          className="inline-flex items-center gap-3.5 rounded-[8px] border border-[#BBF7D0] dark:border-[#1E3A32] bg-[#F0FDF4] dark:bg-[#0D1E1A] hover:bg-[#DCFCE7] dark:hover:bg-[#112722] active:bg-[#BBF7D0] dark:active:bg-[#142E28] px-4 py-3 min-h-[56px] lg:min-w-[232px] transition-colors text-left focus:outline-none"
        >
          <div className="h-9 w-9 rounded-[6px] bg-[#16A34A]/10 dark:bg-[#10B981]/10 flex items-center justify-center shrink-0">
            <SquarePen
              className="h-[17px] w-[17px] text-[#15803D] dark:text-[#34D399]"
              strokeWidth={1.5}
            />
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold leading-tight text-[#20232A] dark:text-[#EDF0F5]">
              Manual Entry
            </div>
            <div className="text-[11.5px] text-[#737B87] dark:text-[#929CAB] mt-0.5 truncate">
              Enter trade details yourself
            </div>
          </div>
        </button>
      </div>

      {/* RIGHT — Session Management */}
      <div className="flex flex-col gap-2 pt-3 border-t border-[#E5E7EB] dark:border-[#29313D] lg:pt-0 lg:border-t-0 lg:border-l lg:pl-5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-medium tracking-[0.08em] uppercase text-[#737B87] dark:text-[#929CAB]">
            SESSION MANAGEMENT
          </span>
          {todayLog?.is_off_day && (
            <span className="rounded-[5px] border border-[#D97706]/30 bg-[#FEF3C7] dark:bg-[#D97706]/15 px-2 py-0.5 text-[10.5px] font-medium text-[#B45309] dark:text-[#FBBF24]">
              Off-Day Logged
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCheckIn}
            className="inline-flex h-9 items-center gap-2 rounded-[7px] border border-[#E5E7EB] dark:border-[#29313D] bg-[#F9FAFB] dark:bg-[#10141B] hover:bg-[#F3F4F6] dark:hover:bg-[#1A202B] px-3 text-[13px] font-medium text-[#737B87] dark:text-[#929CAB] hover:text-[#20232A] dark:hover:text-[#EDF0F5] transition-colors focus:outline-none"
          >
            <Sun className="h-[15px] w-[15px]" strokeWidth={1.5} />
            <span>Check-In</span>
          </button>

          <button
            type="button"
            onClick={onOpenOffDay}
            className="inline-flex h-9 items-center gap-2 rounded-[7px] border border-[#E5E7EB] dark:border-[#29313D] bg-[#F9FAFB] dark:bg-[#10141B] hover:bg-[#F3F4F6] dark:hover:bg-[#1A202B] px-3 text-[13px] font-medium text-[#737B87] dark:text-[#929CAB] hover:text-[#20232A] dark:hover:text-[#EDF0F5] transition-colors focus:outline-none"
          >
            <CalendarOff className="h-[15px] w-[15px]" strokeWidth={1.5} />
            <span>Off-Day</span>
          </button>

          <button
            type="button"
            onClick={onOpenShutdown}
            className="inline-flex h-9 items-center gap-2 rounded-[7px] border border-[#E5E7EB] dark:border-[#29313D] bg-[#F9FAFB] dark:bg-[#10141B] hover:bg-[#F3F4F6] dark:hover:bg-[#1A202B] px-3 text-[13px] font-medium text-[#737B87] dark:text-[#929CAB] hover:text-[#20232A] dark:hover:text-[#EDF0F5] transition-colors focus:outline-none"
          >
            <Moon className="h-[15px] w-[15px]" strokeWidth={1.5} />
            <span>End Day</span>
          </button>
        </div>
      </div>
    </section>
  );
}
