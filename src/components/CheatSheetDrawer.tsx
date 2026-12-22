import { useMemo } from 'react';
import { BookMarked, Pin, X } from 'lucide-react';
import type { Trade } from '../types/trade';
import type { FeeMode } from '../lib/storage';
import { getStoredDailyRule } from '../lib/storage';
import { getEffectivePnl } from '../lib/analytics';
import { formatCurrency, formatRatio } from '../lib/format';

interface CheatSheetDrawerProps {
  isOpen: boolean;
  trades: Trade[];
  feeMode: FeeMode;
  onClose: () => void;
}

export function CheatSheetDrawer({
  isOpen,
  trades,
  feeMode,
  onClose,
}: CheatSheetDrawerProps) {
  const dailyRule = getStoredDailyRule();

  const setups = useMemo(() => {
    const map = new Map<
      string,
      { count: number; wins: number; decided: number; rrSum: number; rrCount: number; netPnl: number }
    >();

    for (const t of trades) {
      const setup = t.setup_tag?.trim();
      if (!setup) continue;
      const prev = map.get(setup) ?? {
        count: 0,
        wins: 0,
        decided: 0,
        rrSum: 0,
        rrCount: 0,
        netPnl: 0,
      };
      const eff = getEffectivePnl(t, feeMode) ?? 0;
      const rrValid = typeof t.risk_reward === 'number' && Number.isFinite(t.risk_reward);

      map.set(setup, {
        count: prev.count + 1,
        wins: prev.wins + (t.status === 'win' ? 1 : 0),
        decided: prev.decided + (t.status === 'win' || t.status === 'loss' ? 1 : 0),
        rrSum: prev.rrSum + (rrValid ? (t.risk_reward as number) : 0),
        rrCount: prev.rrCount + (rrValid ? 1 : 0),
        netPnl: prev.netPnl + eff,
      });
    }

    return Array.from(map.entries())
      .map(([name, s]) => ({
        name,
        count: s.count,
        winRate: s.decided > 0 ? (s.wins / s.decided) * 100 : null,
        avgRR: s.rrCount > 0 ? s.rrSum / s.rrCount : null,
        netPnl: s.netPnl,
      }))
      .sort((a, b) => b.netPnl - a.netPnl || b.count - a.count);
  }, [trades, feeMode]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#131722]/40 dark:bg-black/60">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Setup Cheat Sheet"
        className="relative z-10 w-full max-w-sm bg-white dark:bg-[#1E222D] border-l border-[#E0E3EB] dark:border-[#2A2E39] h-full flex flex-col overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-[#089981] dark:text-[#26A69A]" />
            <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
              Setup Cheat Sheet
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Pinned Daily Focus Rule */}
          <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#787B86]">
              <Pin className="h-3 w-3 text-[#089981] dark:text-[#26A69A]" />
              Pinned Daily Rule
            </div>
            <p className="mt-1 text-xs font-medium text-[#131722] dark:text-[#D1D4DC]">
              {dailyRule || 'No daily rule pinned yet.'}
            </p>
          </div>

          {/* Saved Setup Stats */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
              Your Playbook Setups
            </h3>

            {setups.length === 0 ? (
              <p className="text-xs text-[#787B86]">
                Tag trades with a Setup Tag (e.g. Breakout, Pullback) to build your cheat sheet.
              </p>
            ) : (
              <div className="space-y-2">
                {setups.map((s) => (
                  <div
                    key={s.name}
                    className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#131722] dark:text-[#D1D4DC]">
                        {s.name}
                      </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          s.netPnl > 0
                            ? 'text-[#089981] dark:text-[#26A69A]'
                            : s.netPnl < 0
                              ? 'text-[#F23645]'
                              : 'text-[#787B86]'
                        }`}
                      >
                        {formatCurrency(s.netPnl)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-[#787B86] tabular-nums">
                      <span>{s.count} trades</span>
                      <span>·</span>
                      <span>WR: {s.winRate !== null ? `${s.winRate.toFixed(0)}%` : '—'}</span>
                      <span>·</span>
                      <span>Avg R:R: {formatRatio(s.avgRR)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[#E0E3EB] dark:border-[#2A2E39] text-[11px] text-[#787B86] space-y-1">
            <p className="font-semibold text-[#131722] dark:text-[#D1D4DC]">Shortcuts</p>
            <p>
              <kbd className="rounded border border-[#E0E3EB] dark:border-[#2A2E39] px-1">N</kbd> Log Trade ·{' '}
              <kbd className="rounded border border-[#E0E3EB] dark:border-[#2A2E39] px-1">J/K</kbd> Navigate ·{' '}
              <kbd className="rounded border border-[#E0E3EB] dark:border-[#2A2E39] px-1">Enter</kbd> Edit ·{' '}
              <kbd className="rounded border border-[#E0E3EB] dark:border-[#2A2E39] px-1">Ctrl+K</kbd> Command ·{' '}
              <kbd className="rounded border border-[#E0E3EB] dark:border-[#2A2E39] px-1">P</kbd> Cheat Sheet
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
