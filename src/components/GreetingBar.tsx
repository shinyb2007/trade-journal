import { useMemo, useState } from 'react';
import { Flame, RefreshCw } from 'lucide-react';
import type { Trade } from '../types/trade';

const TRADER_QUOTES = [
  'Protect your capital first. The green candles will follow.',
  "If it wasn't in your plan, it was a donation.",
  'Boring trades pay the bills. Exciting trades teach expensive lessons.',
  'Screenshot the chart, write the truth, close the terminal.',
  'Revenge trading has a 0% win rate in every journal ever written.',
  "One clean A+ setup > five 'maybe' clicks.",
  'Your future self is reading this note. Be honest.',
  'No setup? No trade. Cash is a position too.',
] as const;

interface GreetingBarProps {
  displayName: string;
  trades: Trade[];
  onJumpToAnalytics: () => void;
}

function getTimeGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getDayOfYearIndex(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTradeDayKey(trade: Trade): string | null {
  const raw = trade.visible_date || trade.created_at;
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return raw.trim();
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return toLocalDayKey(parsed);
}

export function GreetingBar({ displayName, trades, onJumpToAnalytics }: GreetingBarProps) {
  const now = new Date();
  const greeting = getTimeGreeting(now);

  const [quoteIdx, setQuoteIdx] = useState(() => getDayOfYearIndex(now) % TRADER_QUOTES.length);

  // Compute consecutive logged days (ending today or yesterday) and current win streak
  const streakInfo = useMemo(() => {
    const loggedDays = new Set<string>();
    for (const t of trades) {
      const key = getTradeDayKey(t);
      if (key) loggedDays.add(key);
    }

    const today = new Date();
    const todayKey = toLocalDayKey(today);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayKey = toLocalDayKey(yesterday);

    let dayStreak = 0;
    if (loggedDays.has(todayKey) || loggedDays.has(yesterdayKey)) {
      const cursor = new Date(loggedDays.has(todayKey) ? today : yesterday);
      while (loggedDays.has(toLocalDayKey(cursor))) {
        dayStreak += 1;
        cursor.setDate(cursor.getDate() - 1);
      }
    }

    // Current consecutive win streak from latest closed trades
    const closed = trades
      .filter((t) => t.status === 'win' || t.status === 'loss')
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    let winStreak = 0;
    for (const t of closed) {
      if (t.status === 'win') winStreak += 1;
      else break;
    }

    return { dayStreak, winStreak };
  }, [trades]);

  function cycleQuote() {
    setQuoteIdx((prev) => (prev + 1) % TRADER_QUOTES.length);
  }

  const hasPositiveStreak = streakInfo.dayStreak > 0 || streakInfo.winStreak > 0;
  const streakLabel =
    streakInfo.dayStreak > 0 && streakInfo.winStreak >= 2
      ? `${streakInfo.dayStreak}d journal streak · ${streakInfo.winStreak}W`
      : streakInfo.dayStreak > 0
        ? `${streakInfo.dayStreak}d journal streak`
        : streakInfo.winStreak > 0
          ? `${streakInfo.winStreak}W streak`
          : 'Fresh slate today';

  return (
    <section className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
      <div className="min-w-0 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
        <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC] whitespace-nowrap">
          {greeting}
          {displayName ? `, ${displayName}` : ''}
        </h2>

        <span className="hidden sm:inline text-[#E0E3EB] dark:text-[#2A2E39]">|</span>

        <div className="flex items-center gap-1.5 min-w-0">
          <p className="text-xs italic text-[#787B86] truncate">
            &ldquo;{TRADER_QUOTES[quoteIdx]}&rdquo;
          </p>
          <button
            type="button"
            onClick={cycleQuote}
            title="Next quote"
            aria-label="Next quote"
            className="shrink-0 rounded p-1 text-[#787B86] hover:text-[#089981] dark:hover:text-[#26A69A] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
          >
            <RefreshCw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Discipline Streak Pill */}
      <button
        type="button"
        onClick={onJumpToAnalytics}
        title="Jump to Analytics"
        className={`self-start md:self-auto shrink-0 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
          hasPositiveStreak
            ? 'bg-[#E6F5F2] text-[#089981] border-[#089981]/25 hover:bg-[#089981]/15 dark:bg-[#26A69A]/15 dark:text-[#26A69A] dark:border-[#26A69A]/30 dark:hover:bg-[#26A69A]/25'
            : 'bg-[#F8F9FD] text-[#787B86] border-[#E0E3EB] hover:text-[#131722] dark:bg-[#131722] dark:text-[#787B86] dark:border-[#2A2E39] dark:hover:text-[#D1D4DC]'
        }`}
      >
        <Flame className="h-3.5 w-3.5" />
        <span>{streakLabel}</span>
      </button>
    </section>
  );
}
