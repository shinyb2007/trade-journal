import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Loader2, MoonStar, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getEffectivePnl, getTradeDayKey, toLocalDayKey } from '../lib/analytics';
import type { FeeMode } from '../lib/storage';
import { formatCurrency } from '../lib/format';
import type { DailyLog, Trade } from '../types/trade';

const SHUTDOWN_MOODS = [
  'Disciplined',
  'Neutral',
  'Frustrated',
  'Overconfident',
  'Grateful',
] as const;

interface ShutdownModalProps {
  isOpen: boolean;
  userId: string;
  trades: Trade[];
  feeMode: FeeMode;
  todayLog: DailyLog | null;
  onClose: () => void;
  onSaved: (log: DailyLog) => void;
}

export function ShutdownModal({
  isOpen,
  userId,
  trades,
  feeMode,
  todayLog,
  onClose,
  onSaved,
}: ShutdownModalProps) {
  const [mood, setMood] = useState<string>('Disciplined');
  const [nextDayNote, setNextDayNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayKey = toLocalDayKey(new Date());

  const todayStats = useMemo(() => {
    const todays = trades.filter((t) => getTradeDayKey(t) === todayKey);
    const wins = todays.filter((t) => t.status === 'win').length;
    const losses = todays.filter((t) => t.status === 'loss').length;
    const pnls = todays
      .map((t) => getEffectivePnl(t, feeMode))
      .filter((v): v is number => v !== null);
    const netPnl = pnls.length > 0 ? pnls.reduce((a, b) => a + b, 0) : null;
    return { count: todays.length, wins, losses, netPnl };
  }, [trades, todayKey, feeMode]);

  useEffect(() => {
    if (isOpen) {
      setMood(todayLog?.shutdown_mood || 'Disciplined');
      setNextDayNote(todayLog?.next_day_note || '');
      setError(null);
    }
  }, [isOpen, todayLog]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const { data, error: upsertError } = await supabase
        .from('daily_logs')
        .upsert(
          {
            user_id: userId,
            day: todayKey,
            shutdown_mood: mood,
            next_day_note: nextDayNote.trim(),
          },
          { onConflict: 'user_id,day' }
        )
        .select()
        .single();

      if (upsertError) throw upsertError;
      onSaved(data as DailyLog);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save shutdown log.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#131722]/50 dark:bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shutdown-title"
        className="w-full max-w-md bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MoonStar className="h-4 w-4 text-[#089981] dark:text-[#26A69A]" />
            <h2 id="shutdown-title" className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
              End-of-Day Shutdown
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Today's Summary */}
          <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] grid grid-cols-3 divide-x divide-[#E0E3EB] dark:divide-[#2A2E39]">
            <div className="px-3 py-2.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#787B86]">
                Today&apos;s Trades
              </div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                {todayStats.count}
              </div>
            </div>
            <div className="px-3 py-2.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#787B86]">
                W / L
              </div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                {todayStats.wins}W · {todayStats.losses}L
              </div>
            </div>
            <div className="px-3 py-2.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#787B86]">
                Net PnL
              </div>
              <div
                className={`mt-0.5 text-sm font-semibold tabular-nums ${
                  todayStats.netPnl === null || todayStats.netPnl === 0
                    ? 'text-[#131722] dark:text-[#D1D4DC]'
                    : todayStats.netPnl > 0
                      ? 'text-[#089981] dark:text-[#26A69A]'
                      : 'text-[#F23645]'
                }`}
              >
                {formatCurrency(todayStats.netPnl)}
              </div>
            </div>
          </div>

          {/* Closing Mood */}
          <div>
            <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5">
              Closing Mood
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SHUTDOWN_MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    mood === m
                      ? 'border-[#089981] bg-[#E6F5F2] text-[#089981] dark:border-[#26A69A] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                      : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Note for Tomorrow */}
          <div>
            <label htmlFor="shutdown-note" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
              Note for Tomorrow
            </label>
            <textarea
              id="shutdown-note"
              rows={2}
              value={nextDayNote}
              onChange={(e) => setNextDayNote(e.target.value)}
              placeholder="One reminder for tomorrow's open..."
              className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none resize-y"
            />
          </div>

          {error && (
            <div className="rounded-md border border-[#F23645]/30 bg-[#FDECEF] dark:bg-[#F23645]/10 px-3 py-2 text-xs text-[#F23645]">
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3.5 py-1.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#2962FF] hover:bg-[#1E53E5] disabled:opacity-60 px-4 py-1.5 text-xs font-semibold text-white"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Complete Shutdown
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
