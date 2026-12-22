import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  CalendarOff,
  Check,
  Flame,
  MessageSquare,
  MoonStar,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import type { DailyLog, Trade } from '../types/trade';
import { getEffectivePnl, getTradeDayKey, toLocalDayKey } from '../lib/analytics';
import { getPersonaCopy } from '../lib/personas';
import {
  getStoredCustomQuotes,
  getStoredDailyRule,
  setStoredCustomQuotes,
  setStoredDailyRule,
  type FeeMode,
  type PersonaId,
} from '../lib/storage';

const DEFAULT_TRADER_QUOTES = [
  'Protect your capital first. The green candles will follow.',
  "If it wasn't in your plan, it was a donation.",
  'Boring trades pay the bills. Exciting trades teach expensive lessons.',
  'Screenshot the chart, write the truth, close the terminal.',
  'Revenge trading has a 0% win rate in every journal ever written.',
  "One clean A+ setup > five 'maybe' clicks.",
  'Your future self is reading this note. Be honest.',
  'No setup? No trade. Cash is a position too.',
] as const;

const DEFAULT_RULE_PLACEHOLDER = 'Max 2 trades today. Wait for candle close.';

interface GreetingBarProps {
  displayName: string;
  persona: PersonaId;
  feeMode: FeeMode;
  trades: Trade[];
  dailyLogs: DailyLog[];
  todayLog: DailyLog | null;
  yesterdayNote: string | null;
  syncedRuleVersion: number;
  onJumpToAnalytics: () => void;
  onJumpToHallOfFame: () => void;
  onOpenCheckIn: () => void;
  onOpenOffDay: () => void;
  onOpenShutdown: () => void;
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

export function GreetingBar({
  displayName,
  persona,
  feeMode,
  trades,
  dailyLogs,
  todayLog,
  yesterdayNote,
  syncedRuleVersion,
  onJumpToAnalytics,
  onJumpToHallOfFame,
  onOpenCheckIn,
  onOpenOffDay,
  onOpenShutdown,
}: GreetingBarProps) {
  const now = new Date();
  const greeting = getTimeGreeting(now);
  const personaCopy = getPersonaCopy(persona);

  const todayKeyStr = toLocalDayKey(now);
  const todayPnlSum = useMemo(() => {
    const todays = trades.filter((t) => getTradeDayKey(t) === todayKeyStr);
    const pnls = todays
      .map((t) => getEffectivePnl(t, feeMode))
      .filter((v): v is number => v !== null);
    if (pnls.length === 0) return null;
    return pnls.reduce((a, b) => a + b, 0);
  }, [trades, todayKeyStr, feeMode]);

  const personaSubline =
    todayPnlSum === null || todayPnlSum === 0
      ? personaCopy.greetingNeutralDay
      : todayPnlSum > 0
        ? personaCopy.greetingGreenDay
        : personaCopy.greetingRedDay;

  const [customQuotes, setCustomQuotes] = useState<string[]>(() => getStoredCustomQuotes());
  const allQuotes = useMemo(
    () => [...customQuotes, ...DEFAULT_TRADER_QUOTES],
    [customQuotes]
  );

  const [quoteIdx, setQuoteIdx] = useState(() => getDayOfYearIndex(now) % allQuotes.length);
  const [addingQuote, setAddingQuote] = useState(false);
  const [newQuoteInput, setNewQuoteInput] = useState('');

  const [dailyRule, setDailyRule] = useState(() => getStoredDailyRule());
  const [editingRule, setEditingRule] = useState(false);
  const [ruleDraft, setRuleDraft] = useState(dailyRule);

  useEffect(() => {
    setDailyRule(getStoredDailyRule());
  }, [syncedRuleVersion]);

  const streakInfo = useMemo(() => {
    const activeDays = new Set<string>();
    for (const t of trades) {
      const key = getTradeDayKey(t);
      if (key) activeDays.add(key);
    }
    for (const log of dailyLogs) {
      if (log.is_off_day && log.day) {
        activeDays.add(log.day);
      }
    }

    const today = new Date();
    const todayKey = toLocalDayKey(today);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayKey = toLocalDayKey(yesterday);

    let dayStreak = 0;
    if (activeDays.has(todayKey) || activeDays.has(yesterdayKey)) {
      const cursor = new Date(activeDays.has(todayKey) ? today : yesterday);
      while (activeDays.has(toLocalDayKey(cursor))) {
        dayStreak += 1;
        cursor.setDate(cursor.getDate() - 1);
      }
    }

    const closed = trades
      .filter((t) => t.status === 'win' || t.status === 'loss')
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    let winStreak = 0;
    for (const t of closed) {
      if (t.status === 'win') winStreak += 1;
      else break;
    }

    return { dayStreak, winStreak };
  }, [trades, dailyLogs]);

  function cycleQuote() {
    setQuoteIdx((prev) => (prev + 1) % allQuotes.length);
  }

  function handleAddQuote(e: FormEvent) {
    e.preventDefault();
    const trimmed = newQuoteInput.trim();
    if (!trimmed) {
      setAddingQuote(false);
      return;
    }
    const next = [trimmed, ...customQuotes];
    setCustomQuotes(next);
    setStoredCustomQuotes(next);
    setQuoteIdx(0);
    setNewQuoteInput('');
    setAddingQuote(false);
  }

  function handleSaveRule() {
    const trimmed = ruleDraft.trim();
    setDailyRule(trimmed);
    setStoredDailyRule(trimmed);
    setEditingRule(false);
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

  const activeQuote = allQuotes[quoteIdx % allQuotes.length] ?? DEFAULT_TRADER_QUOTES[0];

  return (
    <section className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg px-4 py-3 space-y-2.5">
      {/* Row 1: Greeting + Rotating Quote + Action Buttons & Streak Pill */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        <div className="min-w-0 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
          <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC] whitespace-nowrap">
            {greeting}
            {displayName ? `, ${displayName}` : ''}
          </h2>

          <span className="hidden sm:inline text-xs text-[#787B86] whitespace-nowrap">
            {personaSubline}
          </span>

          <span className="hidden sm:inline text-[#E0E3EB] dark:text-[#2A2E39]">|</span>

          {addingQuote ? (
            <form onSubmit={handleAddQuote} className="flex items-center gap-1.5 flex-1 min-w-0">
              <input
                type="text"
                autoFocus
                value={newQuoteInput}
                onChange={(e) => setNewQuoteInput(e.target.value)}
                placeholder="Add personal reminder..."
                className="w-full sm:w-64 rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-2.5 py-1 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/70 focus:border-[#089981] focus:outline-none"
              />
              <button
                type="submit"
                title="Save reminder"
                className="rounded bg-[#089981] text-white p-1 hover:opacity-90"
              >
                <Check className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingQuote(false);
                  setNewQuoteInput('');
                }}
                title="Cancel"
                className="rounded border border-[#E0E3EB] dark:border-[#2A2E39] p-1 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]"
              >
                <X className="h-3 w-3" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-1 min-w-0">
              <p className="text-xs italic text-[#787B86] truncate">
                &ldquo;{activeQuote}&rdquo;
              </p>
              <button
                type="button"
                onClick={cycleQuote}
                title="Next quote"
                aria-label="Next quote"
                className="no-print shrink-0 rounded p-1 text-[#787B86] hover:text-[#089981] dark:hover:text-[#26A69A] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
              >
                <RefreshCw className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setAddingQuote(true)}
                title="Add custom reminder"
                aria-label="Add custom reminder"
                className="no-print shrink-0 rounded p-1 text-[#787B86] hover:text-[#089981] dark:hover:text-[#26A69A] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Check-In, Off-Day, End Day & Discipline Streak Pill */}
        <div className="no-print flex flex-wrap items-center gap-1.5 shrink-0">
          {todayLog?.is_off_day && (
            <span className="rounded-md border border-[#2962FF]/30 bg-[#E3ECFF] dark:bg-[#2962FF]/20 px-2 py-1 text-[11px] font-medium text-[#2962FF] dark:text-[#5B8DEF]">
              Off-Day Logged
            </span>
          )}

          <button
            type="button"
            onClick={onOpenCheckIn}
            className="inline-flex items-center gap-1 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] px-2.5 py-1 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] transition-colors"
          >
            <Sun className="h-3 w-3 text-[#089981] dark:text-[#26A69A]" />
            <span>Check-In</span>
          </button>

          <button
            type="button"
            onClick={onOpenOffDay}
            className="inline-flex items-center gap-1 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] px-2.5 py-1 text-xs font-medium text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] transition-colors"
          >
            <CalendarOff className="h-3 w-3" />
            <span>Off-Day</span>
          </button>

          <button
            type="button"
            onClick={onOpenShutdown}
            className="inline-flex items-center gap-1 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] px-2.5 py-1 text-xs font-medium text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] transition-colors"
          >
            <MoonStar className="h-3 w-3" />
            <span>End Day</span>
          </button>

          <button
            type="button"
            onClick={onJumpToHallOfFame}
            title="Jump to Hall of Fame"
            className="inline-flex items-center gap-1 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] px-2.5 py-1 text-xs font-medium text-[#089981] dark:text-[#26A69A] transition-colors"
          >
            <Award className="h-3 w-3" />
            <span>Reset to Your Best</span>
          </button>

          <button
            type="button"
            onClick={onJumpToAnalytics}
            title="Jump to Analytics"
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
              hasPositiveStreak
                ? 'bg-[#E6F5F2] text-[#089981] border-[#089981]/25 hover:bg-[#089981]/15 dark:bg-[#26A69A]/15 dark:text-[#26A69A] dark:border-[#26A69A]/30 dark:hover:bg-[#26A69A]/25'
                : 'bg-[#F8F9FD] text-[#787B86] border-[#E0E3EB] hover:text-[#131722] dark:bg-[#131722] dark:text-[#787B86] dark:border-[#2A2E39] dark:hover:text-[#D1D4DC]'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>{streakLabel}</span>
          </button>
        </div>
      </div>

      {/* Row 2: Pinned Daily Focus Rule + Yesterday's Note */}
      <div className="pt-2 border-t border-[#E0E3EB] dark:border-[#2A2E39] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[#787B86] shrink-0">
            <Pin className="h-3 w-3 text-[#089981] dark:text-[#26A69A]" />
            Daily Rule:
          </span>

          {editingRule ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveRule();
              }}
              className="flex items-center gap-1.5 flex-1 min-w-0"
            >
              <input
                type="text"
                autoFocus
                value={ruleDraft}
                onChange={(e) => setRuleDraft(e.target.value)}
                onBlur={handleSaveRule}
                placeholder={DEFAULT_RULE_PLACEHOLDER}
                className="flex-1 min-w-0 rounded border border-[#089981] bg-[#F8F9FD] dark:bg-[#131722] px-2.5 py-0.5 text-xs text-[#131722] dark:text-[#D1D4DC] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded bg-[#089981] text-white p-1 hover:opacity-90"
                title="Save rule"
              >
                <Check className="h-3 w-3" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setRuleDraft(dailyRule);
                setEditingRule(true);
              }}
              className="group inline-flex items-center gap-1.5 text-left min-w-0 rounded px-1.5 py-0.5 hover:bg-[#F8F9FD] dark:hover:bg-[#131722] transition-colors"
            >
              <span
                className={`truncate ${
                  dailyRule
                    ? 'font-medium text-[#131722] dark:text-[#D1D4DC]'
                    : 'text-[#787B86] italic'
                }`}
              >
                {dailyRule || `Click to pin a daily rule (e.g. "${DEFAULT_RULE_PLACEHOLDER}")`}
              </span>
              <Pencil className="h-3 w-3 text-[#787B86] opacity-0 group-hover:opacity-100 shrink-0 transition-opacity" />
            </button>
          )}
        </div>

        {yesterdayNote && (
          <div
            title={yesterdayNote}
            className="flex items-center gap-1.5 text-[11px] text-[#787B86] max-w-md truncate"
          >
            <MessageSquare className="h-3 w-3 text-[#2962FF] shrink-0" />
            <span className="font-medium text-[#131722] dark:text-[#D1D4DC] shrink-0">
              Yesterday&apos;s Note:
            </span>
            <span className="truncate">{yesterdayNote}</span>
          </div>
        )}
      </div>
    </section>
  );
}
