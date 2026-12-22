import { useEffect, useState, type FormEvent } from 'react';
import { CalendarOff, Loader2, Sun, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getStoredDailyRule, setStoredDailyRule } from '../lib/storage';
import { toLocalDayKey } from '../lib/analytics';
import type { DailyLog, EnergyLevel } from '../types/trade';

const OFF_DAY_REASONS = [
  'No A+ Setup',
  'Low Energy',
  'Emotional',
  'Choppy Market',
  'Personal',
] as const;

interface PreMarketModalProps {
  isOpen: boolean;
  initialMode: 'checkin' | 'offday';
  userId: string;
  todayLog: DailyLog | null;
  onClose: () => void;
  onSaved: (log: DailyLog) => void;
  onDailyRuleSynced: (rule: string) => void;
}

export function PreMarketModal({
  isOpen,
  initialMode,
  userId,
  todayLog,
  onClose,
  onSaved,
  onDailyRuleSynced,
}: PreMarketModalProps) {
  const [tab, setTab] = useState<'checkin' | 'offday'>(initialMode);
  const [energy, setEnergy] = useState<EnergyLevel>('normal');
  const [bias, setBias] = useState('');
  const [dailyRule, setDailyRule] = useState('');
  const [offDayReason, setOffDayReason] = useState<string>('No A+ Setup');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialMode);
      setEnergy(todayLog?.energy ?? 'normal');
      setBias(todayLog?.pre_market_bias ?? '');
      setDailyRule(todayLog?.daily_rule || getStoredDailyRule() || '');
      setOffDayReason(todayLog?.off_day_reason || 'No A+ Setup');
      setError(null);
    }
  }, [isOpen, initialMode, todayLog]);

  if (!isOpen) return null;

  const todayKey = toLocalDayKey(new Date());

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload: Record<string, unknown> =
        tab === 'checkin'
          ? {
              user_id: userId,
              day: todayKey,
              energy,
              pre_market_bias: bias.trim(),
              daily_rule: dailyRule.trim(),
              is_off_day: false,
              off_day_reason: null,
            }
          : {
              user_id: userId,
              day: todayKey,
              is_off_day: true,
              off_day_reason: offDayReason,
            };

      const { data, error: upsertError } = await supabase
        .from('daily_logs')
        .upsert(payload, { onConflict: 'user_id,day' })
        .select()
        .single();

      if (upsertError) throw upsertError;

      if (tab === 'checkin') {
        const trimmedRule = dailyRule.trim();
        setStoredDailyRule(trimmedRule);
        onDailyRuleSynced(trimmedRule);
      }

      onSaved(data as DailyLog);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save daily log.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#131722]/50 dark:bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="premarket-title"
        className="w-full max-w-md bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between">
          <div className="flex items-center gap-2">
            {tab === 'checkin' ? (
              <Sun className="h-4 w-4 text-[#089981] dark:text-[#26A69A]" />
            ) : (
              <CalendarOff className="h-4 w-4 text-[#2962FF]" />
            )}
            <h2 id="premarket-title" className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
              {tab === 'checkin' ? 'Pre-Market Check-In' : 'Log No-Trade / Off-Day'}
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
          <div className="grid grid-cols-2 gap-1 rounded-md bg-[#F0F3FA] dark:bg-[#131722] p-0.5 border border-[#E0E3EB] dark:border-[#2A2E39]">
            <button
              type="button"
              onClick={() => setTab('checkin')}
              className={`rounded py-1.5 text-xs font-medium transition-colors ${
                tab === 'checkin'
                  ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC]'
                  : 'text-[#787B86]'
              }`}
            >
              Pre-Market Check-In
            </button>
            <button
              type="button"
              onClick={() => setTab('offday')}
              className={`rounded py-1.5 text-xs font-medium transition-colors ${
                tab === 'offday'
                  ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC]'
                  : 'text-[#787B86]'
              }`}
            >
              No-Trade / Off-Day
            </button>
          </div>

          {tab === 'checkin' ? (
            <>
              <div>
                <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5">
                  Energy Level
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['high', 'normal', 'low'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setEnergy(lvl)}
                      className={`rounded-md border py-1.5 text-xs font-medium capitalize transition-colors ${
                        energy === lvl
                          ? 'border-[#089981] bg-[#E6F5F2] text-[#089981] dark:border-[#26A69A] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                          : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="premarket-bias" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Morning Bias
                </label>
                <input
                  id="premarket-bias"
                  type="text"
                  value={bias}
                  onChange={(e) => setBias(e.target.value)}
                  placeholder="Bullish above VWAP, avoiding choppy mid-range."
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="premarket-rule" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Today&apos;s Focus Rule
                </label>
                <input
                  id="premarket-rule"
                  type="text"
                  value={dailyRule}
                  onChange={(e) => setDailyRule(e.target.value)}
                  placeholder="Max 2 trades today. Wait for candle close."
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                />
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#787B86] leading-relaxed">
                Sitting on your hands when there is no edge is a winning trade. Logging an off-day preserves your discipline streak.
              </p>
              <div>
                <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5">
                  Reason
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {OFF_DAY_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setOffDayReason(reason)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                        offDayReason === reason
                          ? 'border-[#2962FF] bg-[#E3ECFF] text-[#2962FF] dark:bg-[#2962FF]/20 dark:text-[#5B8DEF]'
                          : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86]'
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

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
              {tab === 'checkin' ? 'Save Check-In' : 'Confirm Off-Day'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
