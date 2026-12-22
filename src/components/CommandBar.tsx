import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarOff,
  Monitor,
  Moon,
  MoonStar,
  Newspaper,
  Plus,
  Search,
  Sun,
} from 'lucide-react';
import type { Trade } from '../types/trade';
import type { ThemePreference } from '../lib/storage';
import type { NavSection } from './Header';
import { formatCurrency } from '../lib/format';

interface CommandBarProps {
  isOpen: boolean;
  trades: Trade[];
  onClose: () => void;
  onSelectTrade: (trade: Trade) => void;
  onSelectNav: (nav: NavSection) => void;
  onChangeTheme: (theme: ThemePreference) => void;
  onOpenCheckIn: () => void;
  onOpenOffDay: () => void;
  onOpenShutdown: () => void;
  onLogTrade: () => void;
}

export function CommandBar({
  isOpen,
  trades,
  onClose,
  onSelectTrade,
  onSelectNav,
  onChangeTheme,
  onOpenCheckIn,
  onOpenOffDay,
  onOpenShutdown,
  onLogTrade,
}: CommandBarProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (isOpen) {
      setQuery('');
    }
  }, [isOpen]);

  const matchingTrades = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return trades.slice(0, 5);
    return trades
      .filter((t) => {
        const inTicker = t.ticker?.toLowerCase().includes(q) ?? false;
        const inSetup = t.setup_tag?.toLowerCase().includes(q) ?? false;
        return inTicker || inSetup;
      })
      .slice(0, 6);
  }, [trades, query]);

  if (!isOpen) return null;

  const actions = [
    { label: 'Log Trade', icon: Plus, run: onLogTrade },
    { label: 'Go to Journal', icon: BookOpen, run: () => onSelectNav('journal') },
    { label: 'Go to Analytics', icon: BarChart3, run: () => onSelectNav('analytics') },
    { label: 'Go to News', icon: Newspaper, run: () => onSelectNav('news') },
    { label: 'Pre-Market Check-In', icon: Sun, run: onOpenCheckIn },
    { label: 'Log Off-Day', icon: CalendarOff, run: onOpenOffDay },
    { label: 'End-of-Day Shutdown', icon: MoonStar, run: onOpenShutdown },
    { label: 'Theme: Light', icon: Sun, run: () => onChangeTheme('light') },
    { label: 'Theme: Dark', icon: Moon, run: () => onChangeTheme('dark') },
    { label: 'Theme: System', icon: Monitor, run: () => onChangeTheme('system') },
  ].filter((a) => !query.trim() || a.label.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-[#131722]/50 dark:bg-black/60">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Bar"
        className="relative z-10 w-full max-w-lg bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden shadow-lg"
      >
        <div className="px-3.5 py-2.5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center gap-2.5">
          <Search className="h-4 w-4 text-[#787B86] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search trades by ticker/setup, or run an action..."
            className="w-full bg-transparent text-sm text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/70 focus:outline-none"
          />
          <kbd className="rounded border border-[#E0E3EB] dark:border-[#2A2E39] px-1.5 py-0.5 text-[10px] font-mono text-[#787B86]">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {actions.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#787B86]">
                Actions
              </div>
              <div className="space-y-0.5">
                {actions.map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.label}
                      type="button"
                      onClick={() => {
                        onClose();
                        act.run();
                      }}
                      className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors text-left"
                    >
                      <Icon className="h-3.5 w-3.5 text-[#089981] dark:text-[#26A69A]" />
                      <span>{act.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {matchingTrades.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#787B86]">
                Trades
              </div>
              <div className="space-y-0.5">
                {matchingTrades.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectTrade(t);
                    }}
                    className="w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-[#131722] dark:text-[#D1D4DC]">
                        {t.ticker || 'UNKNOWN'}
                      </span>
                      {t.setup_tag && (
                        <span className="rounded bg-[#E3ECFF] dark:bg-[#2962FF]/20 px-1.5 py-0.5 text-[10px] text-[#2962FF] dark:text-[#5B8DEF]">
                          {t.setup_tag}
                        </span>
                      )}
                    </div>
                    <span
                      className={`font-semibold tabular-nums ${
                        t.pnl !== null && t.pnl > 0
                          ? 'text-[#089981] dark:text-[#26A69A]'
                          : t.pnl !== null && t.pnl < 0
                            ? 'text-[#F23645]'
                            : 'text-[#787B86]'
                      }`}
                    >
                      {formatCurrency(t.pnl)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {actions.length === 0 && matchingTrades.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-[#787B86]">No matching results.</p>
          )}
        </div>
      </div>
    </div>
  );
}
