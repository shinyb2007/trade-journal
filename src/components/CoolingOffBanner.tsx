import { useEffect, useState } from 'react';
import { Award, RotateCcw, Timer, X } from 'lucide-react';

interface CoolingOffBannerProps {
  cooldownUntil: number | null;
  onReset: () => void;
  onDismiss: () => void;
  onJumpToHallOfFame: () => void;
}

export function CoolingOffBanner({
  cooldownUntil,
  onReset,
  onDismiss,
  onJumpToHallOfFame,
}: CoolingOffBannerProps) {
  const [remainingMs, setRemainingMs] = useState(() =>
    cooldownUntil ? Math.max(0, cooldownUntil - Date.now()) : 0
  );

  useEffect(() => {
    if (!cooldownUntil) {
      setRemainingMs(0);
      return;
    }

    const update = () => {
      const diff = Math.max(0, cooldownUntil - Date.now());
      setRemainingMs(diff);
      if (diff <= 0) {
        onDismiss();
      }
    };

    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [cooldownUntil, onDismiss]);

  if (!cooldownUntil || remainingMs <= 0) return null;

  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');

  return (
    <div className="no-print rounded-lg border border-[#F59E0B]/40 bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#92400E] dark:text-[#FBBF24]">
      <div className="flex items-center gap-2.5">
        <Timer className="h-4 w-4 shrink-0" />
        <span className="font-semibold">Cooling-Off Timer Active</span>
        <span className="rounded bg-white/80 dark:bg-[#131722] border border-[#F59E0B]/30 px-2 py-0.5 font-mono font-bold tabular-nums">
          {mins}:{secs}
        </span>
        <span className="hidden sm:inline opacity-90">
          Step back after a loss before placing the next trade.
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onJumpToHallOfFame}
          className="inline-flex items-center gap-1 rounded border border-[#089981]/30 bg-white/80 dark:bg-[#131722] px-2 py-1 text-[11px] font-medium text-[#089981] dark:text-[#26A69A] hover:bg-white transition-colors"
        >
          <Award className="h-3 w-3" />
          Reset to Your Best
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded border border-[#F59E0B]/30 bg-white/70 dark:bg-[#131722] px-2 py-1 text-[11px] font-medium hover:bg-white transition-colors"
        >
          <RotateCcw className="h-3 w-3" />
          Reset 15m
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex items-center gap-1 rounded border border-[#F59E0B]/30 bg-white/70 dark:bg-[#131722] px-2 py-1 text-[11px] font-medium hover:bg-white transition-colors"
        >
          <X className="h-3 w-3" />
          Dismiss
        </button>
      </div>
    </div>
  );
}
