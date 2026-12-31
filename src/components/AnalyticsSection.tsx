import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Area,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Award,
  BarChart2,
  Calendar,
  Clock,
  Dices,
  FlipHorizontal2,
  LayoutGrid,
  Printer,
  Sparkles,
  TrendingUp,
  Swords,
} from 'lucide-react';
import type { DailyLog, Trade } from '../types/trade';
import type { FeeMode, PersonaId } from '../lib/storage';
import { getPersonaCopy } from '../lib/personas';
import { GallerySection, type GalleryTab } from './GallerySection';
import {
  CLOSED_STATUSES,
  formatHoldDuration,
  getEffectivePnl,
  getTradeDayKey,
  isRuleViolation,
  toLocalDayKey,
} from '../lib/analytics';
import { formatCurrency, formatDate, formatRatio } from '../lib/format';

export type AnalyticsTab = 'overview' | 'playbook' | 'galleries' | 'fun';

interface AnalyticsSectionProps {
  trades: Trade[];
  dailyLogs: DailyLog[];
  feeMode: FeeMode;
  persona: PersonaId;
  blurBalance: boolean;
  rOnlyMode: boolean;
  activeTab: AnalyticsTab;
  onChangeTab: (tab: AnalyticsTab) => void;
  galleryTab: GalleryTab;
  onChangeGalleryTab: (tab: GalleryTab) => void;
  onChangeFeeMode: (mode: FeeMode) => void;
  resolvedTheme: 'light' | 'dark';
  onSelectTrade: (trade: Trade) => void;
}

function getTradeDate(trade: Trade): Date | null {
  const raw = trade.visible_date || trade.created_at;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getMonthKey(trade: Trade): string | null {
  const d = getTradeDate(trade);
  if (!d) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function formatMonthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  if (!y || !m) return key;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

interface EquityPoint {
  index: number;
  label: string;
  fullDate: string;
  ticker: string;
  tradePnl: number;
  actualCumPnl: number;
  disciplinedCumPnl: number;
  isViolation: boolean;
}

interface MistakeStat {
  name: string;
  count: number;
  pnlImpact: number;
}

interface SetupRow {
  setup: string;
  count: number;
  winRate: number | null;
  avgRR: number | null;
  netPnl: number;
  health: 'Hot' | 'Cooling' | 'Hibernating';
}

interface HourStat {
  hourLabel: string;
  pnl: number;
  count: number;
  winRate: number | null;
}

export function AnalyticsSection({
  trades,
  dailyLogs,
  feeMode,
  persona,
  blurBalance,
  rOnlyMode,
  activeTab,
  onChangeTab,
  galleryTab,
  onChangeGalleryTab,
  onChangeFeeMode,
  resolvedTheme,
  onSelectTrade,
}: AnalyticsSectionProps) {
  const personaCopy = getPersonaCopy(persona);
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [rightTab, setRightTab] = useState<'mistakes' | 'reflections'>('mistakes');

  const isDark = resolvedTheme === 'dark';
  const gridStroke = isDark ? '#2A2E39' : '#E0E3EB';
  const tickColor = isDark ? '#868993' : '#787B86';
  const yCategoryColor = isDark ? '#D1D4DC' : '#131722';
  const barCursorFill = isDark ? 'rgba(255,255,255,0.03)' : '#F8F9FD';
  const greenHex = isDark ? '#26A69A' : '#089981';

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const t of trades) {
      const key = getMonthKey(t);
      if (key) set.add(key);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [trades]);

  const monthTrades = useMemo(() => {
    if (selectedMonth === 'all') return trades;
    return trades.filter((t) => getMonthKey(t) === selectedMonth);
  }, [trades, selectedMonth]);

  // 1. Actual vs Disciplined Equity Curve + Rule Violation Leak
  const {
    equityData,
    netPnl,
    winRate,
    closedCount,
  } = useMemo(() => {
    const closed = monthTrades
      .filter((t) => CLOSED_STATUSES.has(t.status) && getEffectivePnl(t, feeMode) !== null)
      .sort((a, b) => {
        const da = getTradeDate(a)?.getTime() ?? 0;
        const db = getTradeDate(b)?.getTime() ?? 0;
        if (da !== db) return da - db;
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      });

    let actualRunning = 0;
    let disciplinedRunning = 0;
    let violations = 0;

    const points: EquityPoint[] = closed.map((t, idx) => {
      const pnlVal = getEffectivePnl(t, feeMode) ?? 0;
      const violated = isRuleViolation(t);
      actualRunning += pnlVal;
      if (!violated) {
        disciplinedRunning += pnlVal;
      } else {
        violations += 1;
      }

      const d = getTradeDate(t);
      const shortDate = d
        ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : `#${idx + 1}`;

      return {
        index: idx + 1,
        label: shortDate,
        fullDate: t.visible_date || formatDate(t.created_at),
        ticker: t.ticker || 'TRADE',
        tradePnl: Number(pnlVal.toFixed(2)),
        actualCumPnl: Number(actualRunning.toFixed(2)),
        disciplinedCumPnl: Number(disciplinedRunning.toFixed(2)),
        isViolation: violated,
      };
    });

    const wins = closed.filter((t) => t.status === 'win').length;
    const losses = closed.filter((t) => t.status === 'loss').length;
    const decided = wins + losses;

    return {
      equityData: points,
      netPnl: Number(actualRunning.toFixed(2)),
      disciplinedPnl: Number(disciplinedRunning.toFixed(2)),
      ruleLeak: Number((actualRunning - disciplinedRunning).toFixed(2)),
      violationCount: violations,
      winRate: decided > 0 ? (wins / decided) * 100 : null,
      closedCount: closed.length,
    };
  }, [monthTrades, feeMode]);

  // 2. Discipline Score (0–100%) & "What's My Edge?" 2-Sentence Bio
  const { disciplineScore, reviewedCount, edgeBio } = useMemo(() => {
    const scope = monthTrades.filter(
      (t) =>
        CLOSED_STATUSES.has(t.status) ||
        (Array.isArray(t.mistake_tags) && t.mistake_tags.length > 0)
    );
    const total = scope.length;
    const clean = scope.filter((t) => !isRuleViolation(t)).length;
    const score = total > 0 ? Math.round((clean / total) * 100) : null;

    // Strongest setup_tag (fallback to ticker)
    const closedWithSetup = monthTrades.filter((t) => CLOSED_STATUSES.has(t.status));
    const hasSetupTags = closedWithSetup.some((t) => Boolean(t.setup_tag?.trim()));

    const groupMap = new Map<
      string,
      { wins: number; decided: number; pnlSum: number; count: number }
    >();

    for (const t of closedWithSetup) {
      const key = hasSetupTags
        ? t.setup_tag?.trim() || 'Untagged'
        : t.ticker?.trim() || 'Unknown';
      const prev = groupMap.get(key) ?? { wins: 0, decided: 0, pnlSum: 0, count: 0 };
      const eff = getEffectivePnl(t, feeMode) ?? 0;
      const isWin = t.status === 'win';
      const isDecided = t.status === 'win' || t.status === 'loss';
      groupMap.set(key, {
        wins: prev.wins + (isWin ? 1 : 0),
        decided: prev.decided + (isDecided ? 1 : 0),
        pnlSum: prev.pnlSum + eff,
        count: prev.count + 1,
      });
    }

    let bestLabel = '';
    let bestWinRate = -1;
    let bestAvgPnl = -Infinity;
    for (const [label, g] of groupMap.entries()) {
      const wr = g.decided > 0 ? (g.wins / g.decided) * 100 : 0;
      const avg = g.count > 0 ? g.pnlSum / g.count : 0;
      if (wr > bestWinRate || (wr === bestWinRate && avg > bestAvgPnl)) {
        bestLabel = label;
        bestWinRate = wr;
        bestAvgPnl = avg;
      }
    }

    // Most frequent mistake_tag & dollar cost
    const mistakeMap = new Map<string, { count: number; pnlCost: number }>();
    for (const t of monthTrades) {
      if (!Array.isArray(t.mistake_tags)) continue;
      const eff = getEffectivePnl(t, feeMode) ?? 0;
      for (const raw of t.mistake_tags) {
        const tag = raw.trim();
        if (!tag) continue;
        const prev = mistakeMap.get(tag) ?? { count: 0, pnlCost: 0 };
        mistakeMap.set(tag, { count: prev.count + 1, pnlCost: prev.pnlCost + eff });
      }
    }

    let topMistake = '';
    let topMistakeCount = 0;
    let topMistakeCost = 0;
    for (const [tag, m] of mistakeMap.entries()) {
      if (m.count > topMistakeCount) {
        topMistake = tag;
        topMistakeCount = m.count;
        topMistakeCost = m.pnlCost;
      }
    }

    let sentence1 = 'Log a few closed trades with setup tags to uncover your statistical edge.';
    if (bestLabel) {
      const kind = hasSetupTags ? 'setup' : 'ticker';
      sentence1 = `Your strongest ${kind} is "${bestLabel}" with a ${bestWinRate.toFixed(0)}% win rate (avg ${formatCurrency(bestAvgPnl)}/trade).`;
    }

    let sentence2 = 'No recurring mistake tags logged yet—keep following your plan.';
    if (topMistake) {
      sentence2 = `Your most frequent leak is "${topMistake}" (${topMistakeCount}x, ${formatCurrency(topMistakeCost)} net impact).`;
    }

    return {
      disciplineScore: score,
      reviewedCount: total,
      edgeBio: `${sentence1} ${sentence2}`,
    };
  }, [monthTrades, feeMode]);

  // 3. Mistake frequency + PnL impact
  const mistakeStats = useMemo<MistakeStat[]>(() => {
    const map = new Map<string, { count: number; pnlImpact: number }>();
    for (const t of monthTrades) {
      if (!Array.isArray(t.mistake_tags) || t.mistake_tags.length === 0) continue;
      const pnlVal = getEffectivePnl(t, feeMode) ?? 0;
      for (const rawTag of t.mistake_tags) {
        const tag = rawTag.trim();
        if (!tag) continue;
        const prev = map.get(tag) ?? { count: 0, pnlImpact: 0 };
        map.set(tag, {
          count: prev.count + 1,
          pnlImpact: prev.pnlImpact + pnlVal,
        });
      }
    }
    return Array.from(map.entries())
      .map(([name, stat]) => ({
        name,
        count: stat.count,
        pnlImpact: Number(stat.pnlImpact.toFixed(2)),
      }))
      .sort((a, b) => b.count - a.count || a.pnlImpact - b.pnlImpact);
  }, [monthTrades, feeMode]);

  // 4. Recent Reflections
  const reflections = useMemo(() => {
    return monthTrades
      .filter(
        (t) =>
          (t.what_went_well && t.what_went_well.trim() !== '') ||
          (t.mistake_notes && t.mistake_notes.trim() !== '')
      )
      .slice(0, 8);
  }, [monthTrades]);

  // 5. Playbook Leaderboard & Setup Health
  const playbookRows = useMemo<SetupRow[]>(() => {
    const map = new Map<
      string,
      {
        count: number;
        wins: number;
        decided: number;
        rrSum: number;
        rrCount: number;
        netPnl: number;
        latestMs: number;
      }
    >();

    for (const t of monthTrades) {
      const setup = t.setup_tag?.trim() || 'Untagged';
      const prev = map.get(setup) ?? {
        count: 0,
        wins: 0,
        decided: 0,
        rrSum: 0,
        rrCount: 0,
        netPnl: 0,
        latestMs: 0,
      };
      const eff = getEffectivePnl(t, feeMode) ?? 0;
      const rrValid = typeof t.risk_reward === 'number' && Number.isFinite(t.risk_reward);
      const ms = getTradeDate(t)?.getTime() ?? 0;

      map.set(setup, {
        count: prev.count + 1,
        wins: prev.wins + (t.status === 'win' ? 1 : 0),
        decided: prev.decided + (t.status === 'win' || t.status === 'loss' ? 1 : 0),
        rrSum: prev.rrSum + (rrValid ? (t.risk_reward as number) : 0),
        rrCount: prev.rrCount + (rrValid ? 1 : 0),
        netPnl: prev.netPnl + eff,
        latestMs: Math.max(prev.latestMs, ms),
      });
    }

    const twentyOneDaysMs = 21 * 24 * 60 * 60 * 1000;
    const nowMs = Date.now();

    return Array.from(map.entries())
      .map(([setup, s]) => {
        const wr = s.decided > 0 ? (s.wins / s.decided) * 100 : null;
        const avgRR = s.rrCount > 0 ? s.rrSum / s.rrCount : null;
        const stale = s.latestMs > 0 && nowMs - s.latestMs > twentyOneDaysMs;

        let health: SetupRow['health'] = 'Cooling';
        if (stale || (wr !== null && wr < 40)) {
          health = 'Hibernating';
        } else if ((wr !== null && wr >= 55) || (wr === null && s.netPnl > 0)) {
          health = 'Hot';
        }

        return {
          setup,
          count: s.count,
          winRate: wr,
          avgRR,
          netPnl: Number(s.netPnl.toFixed(2)),
          health,
        };
      })
      .sort((a, b) => b.netPnl - a.netPnl || b.count - a.count);
  }, [monthTrades, feeMode]);

  // 6. Hold-Time Comparison (Avg Win Hold vs Avg Loss Hold)
  const holdStats = useMemo(() => {
    const winHolds = monthTrades
      .filter(
        (t) =>
          t.status === 'win' &&
          typeof t.hold_minutes === 'number' &&
          Number.isFinite(t.hold_minutes)
      )
      .map((t) => t.hold_minutes as number);

    const lossHolds = monthTrades
      .filter(
        (t) =>
          t.status === 'loss' &&
          typeof t.hold_minutes === 'number' &&
          Number.isFinite(t.hold_minutes)
      )
      .map((t) => t.hold_minutes as number);

    const avgWin =
      winHolds.length > 0
        ? winHolds.reduce((a, b) => a + b, 0) / winHolds.length
        : null;
    const avgLoss =
      lossHolds.length > 0
        ? lossHolds.reduce((a, b) => a + b, 0) / lossHolds.length
        : null;

    const holdingLosersTooLong =
      avgWin !== null && avgLoss !== null && avgWin > 0 && avgLoss > avgWin * 1.5;

    return { avgWin, avgLoss, holdingLosersTooLong };
  }, [monthTrades]);

  // 7. Time-of-Day PnL Breakdown (local hour from created_at)
  const hourlyStats = useMemo<HourStat[]>(() => {
    const map = new Map<number, { pnl: number; count: number; wins: number; decided: number }>();
    for (const t of monthTrades) {
      if (!CLOSED_STATUSES.has(t.status)) continue;
      const eff = getEffectivePnl(t, feeMode);
      if (eff === null) continue;
      const d = new Date(t.created_at);
      if (Number.isNaN(d.getTime())) continue;
      const hr = d.getHours();
      const prev = map.get(hr) ?? { pnl: 0, count: 0, wins: 0, decided: 0 };
      map.set(hr, {
        pnl: prev.pnl + eff,
        count: prev.count + 1,
        wins: prev.wins + (t.status === 'win' ? 1 : 0),
        decided: prev.decided + (t.status === 'win' || t.status === 'loss' ? 1 : 0),
      });
    }

    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([hr, s]) => ({
        hourLabel: `${String(hr).padStart(2, '0')}:00`,
        pnl: Number(s.pnl.toFixed(2)),
        count: s.count,
        winRate: s.decided > 0 ? Math.round((s.wins / s.decided) * 100) : null,
      }));
  }, [monthTrades, feeMode]);

  const disciplineBarColor =
    disciplineScore === null
      ? 'bg-[#787B86]'
      : disciplineScore >= 75
        ? 'bg-[#089981] dark:bg-[#26A69A]'
        : disciplineScore >= 50
          ? 'bg-[#F59E0B]'
          : 'bg-[#F23645]';

  // 8. 12-Week Calendar Heatmap (84 days grouped into 12 columns x 7 rows)
  const calendarWeeks = useMemo(() => {
    const dayStats = new Map<string, { count: number; pnl: number; offDayReason: string | null }>();

    for (const log of dailyLogs) {
      if (log.is_off_day && log.day) {
        dayStats.set(log.day, {
          count: 0,
          pnl: 0,
          offDayReason: log.off_day_reason || 'Off-Day',
        });
      }
    }

    for (const t of trades) {
      const key = getTradeDayKey(t);
      if (!key) continue;
      const prev = dayStats.get(key) ?? { count: 0, pnl: 0, offDayReason: null };
      const eff = getEffectivePnl(t, feeMode) ?? 0;
      dayStats.set(key, {
        count: prev.count + 1,
        pnl: Number((prev.pnl + eff).toFixed(2)),
        offDayReason: prev.offDayReason,
      });
    }

    const today = new Date();
    const totalDays = 84;
    const days: {
      key: string;
      label: string;
      count: number;
      pnl: number;
      offDayReason: string | null;
    }[] = [];

    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = toLocalDayKey(d);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const stat = dayStats.get(key);
      days.push({
        key,
        label,
        count: stat?.count ?? 0,
        pnl: stat?.pnl ?? 0,
        offDayReason: stat?.offDayReason ?? null,
      });
    }

    const weeks: (typeof days)[] = [];
    for (let w = 0; w < 12; w++) {
      weeks.push(days.slice(w * 7, w * 7 + 7));
    }
    return weeks;
  }, [trades, dailyLogs, feeMode]);

  // 9. Trader Skill Tree — 4-Bar RPG Profile (Patience, Precision, Grit, Consistency)
  const skillTree = useMemo(() => {
    const total = monthTrades.length;
    if (total === 0) {
      return [
        { label: 'Patience', score: 0, hint: 'No FOMO / Late Entry / Overtrading' },
        { label: 'Precision', score: 0, hint: 'Execution stars or >=1.5R wins' },
        { label: 'Grit', score: 0, hint: 'Clean / Good Losses' },
        { label: 'Consistency', score: 0, hint: 'No rule bypass + setup tagged' },
      ];
    }

    const impatienceTags = new Set(['fomo', 'late entry', 'overtrading']);
    const patientCount = monthTrades.filter((t) => {
      const tags = (t.mistake_tags ?? []).map((m) => m.toLowerCase().trim());
      return !tags.some((m) => impatienceTags.has(m));
    }).length;
    const patience = Math.round((patientCount / total) * 100);

    const starTrades = monthTrades.filter(
      (t) => typeof t.execution_stars === 'number' && Number.isFinite(t.execution_stars)
    );
    let precision = 0;
    if (starTrades.length > 0) {
      const avgStars =
        starTrades.reduce((acc, t) => acc + (t.execution_stars as number), 0) / starTrades.length;
      precision = Math.round((avgStars / 3) * 100);
    } else {
      const wins = monthTrades.filter((t) => t.status === 'win');
      if (wins.length > 0) {
        const highRRWins = wins.filter(
          (t) => typeof t.risk_reward === 'number' && t.risk_reward >= 1.5
        ).length;
        precision = Math.round((highRRWins / wins.length) * 100);
      }
    }

    const losses = monthTrades.filter((t) => t.status === 'loss');
    let grit = 100;
    if (losses.length > 0) {
      const cleanLosses = losses.filter(
        (t) =>
          t.loss_type === 'good_loss' ||
          (!t.loss_type && (!t.mistake_tags || t.mistake_tags.length === 0))
      ).length;
      grit = Math.round((cleanLosses / losses.length) * 100);
    }

    const consistentCount = monthTrades.filter(
      (t) => t.is_rule_bypass !== true && Boolean(t.setup_tag?.trim())
    ).length;
    const consistency = Math.round((consistentCount / total) * 100);

    return [
      { label: 'Patience', score: patience, hint: 'No FOMO / Late Entry / Overtrading' },
      { label: 'Precision', score: precision, hint: 'Execution stars or >=1.5R wins' },
      { label: 'Grit', score: grit, hint: 'Clean / Good Losses' },
      { label: 'Consistency', score: consistency, hint: 'No rule bypass + setup tagged' },
    ];
  }, [monthTrades]);

  // 10. "The Mirror" (Inverse Habits)
  const mirrorStats = useMemo(() => {
    const worstMistake = mistakeStats
      .slice()
      .sort((a, b) => a.pnlImpact - b.pnlImpact)[0];
    if (!worstMistake) return null;
    const skipPnl = Number((netPnl - worstMistake.pnlImpact).toFixed(2));
    const reversePnl = Number((netPnl - 2 * worstMistake.pnlImpact).toFixed(2));
    return {
      mistakeName: worstMistake.name,
      count: worstMistake.count,
      impact: worstMistake.pnlImpact,
      skipPnl,
      reversePnl,
    };
  }, [mistakeStats, netPnl]);

  // 11. Coin Flip Challenge (1,000 Monte Carlo 50% coin-flip traders)
  const coinFlipStats = useMemo(() => {
    const closed = monthTrades.filter(
      (t) => CLOSED_STATUSES.has(t.status) && getEffectivePnl(t, feeMode) !== null
    );
    if (closed.length < 3) return null;

    const winPnls = closed
      .filter((t) => (getEffectivePnl(t, feeMode) ?? 0) > 0)
      .map((t) => getEffectivePnl(t, feeMode) as number);
    const lossPnls = closed
      .filter((t) => (getEffectivePnl(t, feeMode) ?? 0) < 0)
      .map((t) => Math.abs(getEffectivePnl(t, feeMode) as number));

    const avgWin =
      winPnls.length > 0 ? winPnls.reduce((a, b) => a + b, 0) / winPnls.length : 100;
    const avgLoss =
      lossPnls.length > 0 ? lossPnls.reduce((a, b) => a + b, 0) / lossPnls.length : 100;

    // Deterministic seeded PRNG (Mulberry32) so results don't flicker on unrelated re-renders
    let seed = closed.length * 2654435761 + Math.round(Math.abs(netPnl) * 100);
    const rand = () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const trials = 1000;
    let beaten = 0;
    for (let i = 0; i < trials; i++) {
      let simPnl = 0;
      for (let j = 0; j < closed.length; j++) {
        simPnl += rand() < 0.5 ? avgWin : -avgLoss;
      }
      if (netPnl > simPnl) beaten += 1;
    }

    const percentile = Math.round((beaten / trials) * 100);
    return { percentile, tradeCount: closed.length };
  }, [monthTrades, feeMode, netPnl]);

  const blurClass = !rOnlyMode && blurBalance ? 'blur-sm hover:blur-none transition-all' : '';

  const ANALYTICS_TABS: { id: AnalyticsTab; label: string; icon: typeof LayoutGrid }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'playbook', label: 'Playbook & Timing', icon: BarChart2 },
    { id: 'galleries', label: 'Galleries', icon: Award },
    { id: 'fun', label: 'Fun & Sim', icon: Dices },
  ];

  return (
    <section id="analytics-section" className="space-y-4">
      {/* Segmented Analytics Tabs */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] p-1">
          {ANALYTICS_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#2962FF] text-white'
                    : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          title="Print PDF Report"
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] px-3 py-1.5 text-xs font-medium text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] transition-colors"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Print Report</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* Row 1: "What's My Edge?" Bio + Discipline Score (0–100%) + Rule Violation Leak */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-8 bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-5 flex flex-col justify-between gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#089981] dark:text-[#26A69A]" />
                  <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
                    What&apos;s My Edge?
                  </h2>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="text-xs text-[#787B86]">Discipline Score</span>
                  <span className="text-sm font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                    {disciplineScore !== null ? `${disciplineScore}%` : '—'}
                  </span>
                  <div className="w-24 h-2 rounded-full bg-[#F0F3FA] dark:bg-[#131722] border border-[#E0E3EB] dark:border-[#2A2E39] overflow-hidden">
                    <div
                      className={`h-full transition-all ${disciplineBarColor}`}
                      style={{ width: `${disciplineScore ?? 0}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#787B86] tabular-nums hidden sm:inline">
                    ({reviewedCount} trades)
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#787B86] leading-relaxed">{edgeBio}</p>
            </div>

            {/* Rule Violation / R-Leak Counter Card */}
            <div className="xl:col-span-4 bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
                  Avg Profit per Trade
                </span>
                <TrendingUp
                  className={`h-4 w-4 ${
                    closedCount > 0 && netPnl < 0
                      ? 'text-[#F23645]'
                      : 'text-[#089981] dark:text-[#26A69A]'
                  }`}
                />
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span
                  className={`text-2xl font-semibold tabular-nums ${blurClass} ${
                    closedCount === 0
                      ? 'text-[#131722] dark:text-[#D1D4DC]'
                      : netPnl < 0
                        ? 'text-[#F23645]'
                        : 'text-[#089981] dark:text-[#26A69A]'
                  }`}
                >
                  {closedCount > 0 ? formatCurrency(netPnl / closedCount) : '—'}
                </span>
                <span className="text-xs text-[#787B86] tabular-nums">
                  {closedCount} closed {closedCount === 1 ? 'trade' : 'trades'}
                </span>
              </div>

              <p className="mt-1.5 text-[11px] text-[#787B86]">
                Total P&amp;L (<span className={blurClass}>{formatCurrency(netPnl)}</span>) across your{' '}
                {winRate !== null ? winRate.toFixed(0) : '0'}% win rate
              </p>
            </div>
          </div>

          {/* Row 2: Equity Curve (Actual vs Disciplined) + Mistake Breakdown / Reflections */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Equity Curve (7 cols) */}
        <div className="xl:col-span-7 bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39]">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
                  Equity Curve
                </h2>
                <div className="flex items-center gap-3 text-[11px] text-[#787B86]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-0.5 w-3 bg-[#2962FF] inline-block" />
                    Actual
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-0.5 w-3 border-t-2 border-dashed border-[#089981] dark:border-[#26A69A] inline-block" />
                    Disciplined
                  </span>
                </div>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#787B86]">
                <span>
                  {feeMode === 'net' ? 'Net' : 'Gross'} PnL:{' '}
                  <strong
                    className={`font-semibold tabular-nums ${
                      closedCount === 0
                        ? 'text-[#131722] dark:text-[#D1D4DC]'
                        : netPnl > 0
                          ? 'text-[#089981] dark:text-[#26A69A]'
                          : netPnl < 0
                            ? 'text-[#F23645]'
                            : 'text-[#131722] dark:text-[#D1D4DC]'
                    }`}
                  >
                    {closedCount > 0 ? formatCurrency(netPnl) : '—'}
                  </strong>
                </span>
                <span>
                  Win Rate:{' '}
                  <strong className="font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                    {winRate !== null ? `${winRate.toFixed(1)}%` : '—'}
                  </strong>
                </span>
                <span>
                  Closed:{' '}
                  <strong className="font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                    {closedCount}
                  </strong>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <div className="inline-flex rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F0F3FA] dark:bg-[#131722] p-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => onChangeFeeMode('gross')}
                  className={`rounded px-2 py-0.5 transition-colors ${
                    feeMode === 'gross'
                      ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC]'
                      : 'text-[#787B86]'
                  }`}
                >
                  Gross
                </button>
                <button
                  type="button"
                  onClick={() => onChangeFeeMode('net')}
                  className={`rounded px-2 py-0.5 transition-colors ${
                    feeMode === 'net'
                      ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC]'
                      : 'text-[#787B86]'
                  }`}
                >
                  Net
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#787B86] shrink-0" />
                <select
                  aria-label="Filter analytics by month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-2.5 py-1 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] focus:border-[#089981] focus:outline-none cursor-pointer"
                >
                  <option value="all">All Months</option>
                  {availableMonths.map((key) => (
                    <option key={key} value={key}>
                      {formatMonthLabel(key)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="mt-4 h-[250px] w-full">
            {equityData.length === 0 ? (
              <div className="h-full rounded-md border border-dashed border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex flex-col items-center justify-center px-4 text-center">
                <p className="text-xs font-semibold text-[#131722] dark:text-[#D1D4DC]">
                  No closed trades with PnL{' '}
                  {selectedMonth === 'all' ? 'yet' : `in ${formatMonthLabel(selectedMonth)}`}
                </p>
                <p className="mt-1 text-xs text-[#787B86] max-w-xs">
                  {personaCopy.emptyAnalyticsLine}
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={equityData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tvActualFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2962FF" stopOpacity={0.14} />
                      <stop offset="100%" stopColor="#2962FF" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={{ stroke: gridStroke }}
                    tickLine={false}
                    minTickGap={20}
                  />
                  <YAxis
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                    tickFormatter={(v: number) => `$${v}`}
                  />
                  <ReferenceLine y={0} stroke={gridStroke} strokeDasharray="4 4" />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const p = payload[0].payload as EquityPoint;
                      const gap = Number((p.actualCumPnl - p.disciplinedCumPnl).toFixed(2));
                      return (
                        <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] px-3 py-2 text-xs space-y-1 shadow-sm">
                          <div className="flex items-center justify-between gap-4">
                            <span className="font-semibold text-[#131722] dark:text-[#D1D4DC]">
                              {p.ticker}
                            </span>
                            <span className="text-[#787B86] tabular-nums">{p.fullDate}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-[#787B86]">Trade PnL</span>
                            <span
                              className={`font-semibold tabular-nums ${
                                p.tradePnl >= 0 ? 'text-[#089981] dark:text-[#26A69A]' : 'text-[#F23645]'
                              }`}
                            >
                              {formatCurrency(p.tradePnl)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4 pt-1 border-t border-[#E0E3EB] dark:border-[#2A2E39]">
                            <span className="text-[#787B86]">Actual</span>
                            <span className="font-semibold tabular-nums text-[#2962FF] dark:text-[#5B8DEF]">
                              {formatCurrency(p.actualCumPnl)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-[#787B86]">Disciplined</span>
                            <span className="font-semibold tabular-nums text-[#089981] dark:text-[#26A69A]">
                              {formatCurrency(p.disciplinedCumPnl)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-[#787B86]">Gap</span>
                            <span
                              className={`font-semibold tabular-nums ${
                                gap < 0 ? 'text-[#F23645]' : 'text-[#089981] dark:text-[#26A69A]'
                              }`}
                            >
                              {formatCurrency(gap)}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="actualCumPnl"
                    stroke="#2962FF"
                    strokeWidth={2}
                    fill="url(#tvActualFill)"
                    activeDot={{
                      r: 4,
                      fill: '#2962FF',
                      stroke: isDark ? '#1E222D' : '#FFFFFF',
                      strokeWidth: 2,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="disciplinedCumPnl"
                    stroke={greenHex}
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                    activeDot={{
                      r: 4,
                      fill: greenHex,
                      stroke: isDark ? '#1E222D' : '#FFFFFF',
                      strokeWidth: 2,
                    }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Mistake Breakdown & Reflections Feed (5 cols) */}
        <div className="xl:col-span-5 bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39]">
            <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
              {rightTab === 'mistakes' ? 'Mistake Breakdown' : 'Recent Reflections'}
            </h2>

            <div className="inline-flex rounded-md bg-[#F0F3FA] dark:bg-[#131722] p-0.5 border border-[#E0E3EB] dark:border-[#2A2E39]">
              <button
                type="button"
                onClick={() => setRightTab('mistakes')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  rightTab === 'mistakes'
                    ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC]'
                    : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
                }`}
              >
                Mistakes
              </button>
              <button
                type="button"
                onClick={() => setRightTab('reflections')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  rightTab === 'reflections'
                    ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC]'
                    : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
                }`}
              >
                Reflections
              </button>
            </div>
          </div>

          {rightTab === 'mistakes' ? (
            <div className="mt-4 flex-1 min-h-[250px]">
              {mistakeStats.length === 0 ? (
                <div className="h-[250px] rounded-md border border-dashed border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex flex-col items-center justify-center px-4 text-center">
                  <p className="text-xs font-semibold text-[#131722] dark:text-[#D1D4DC]">
                    No mistakes tagged yet
                  </p>
                  <p className="mt-1 text-xs text-[#787B86] max-w-xs">
                    Tag mistakes like FOMO or Moved SL in any trade to see frequency and PnL impact.
                  </p>
                </div>
              ) : (
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={mistakeStats}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                    >
                      <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" horizontal={false} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fill: tickColor, fontSize: 11 }}
                        axisLine={{ stroke: gridStroke }}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={96}
                        tick={{ fill: yCategoryColor, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: barCursorFill }}
                        content={({ active, payload }) => {
                          if (!active || !payload || !payload.length) return null;
                          const m = payload[0].payload as MistakeStat;
                          return (
                            <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] px-3 py-2 text-xs space-y-1 shadow-sm">
                              <p className="font-semibold text-[#131722] dark:text-[#D1D4DC]">
                                {m.name}
                              </p>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-[#787B86]">Count</span>
                                <span className="font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                                  {m.count}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-[#787B86]">PnL Impact</span>
                                <span
                                  className={`font-semibold tabular-nums ${
                                    m.pnlImpact >= 0
                                      ? 'text-[#089981] dark:text-[#26A69A]'
                                      : 'text-[#F23645]'
                                  }`}
                                >
                                  {formatCurrency(m.pnlImpact)}
                                </span>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="count" fill="#F23645" radius={[0, 4, 4, 0]} maxBarSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-2 flex-1 max-h-[266px] overflow-y-auto divide-y divide-[#E0E3EB] dark:divide-[#2A2E39]">
              {reflections.length === 0 ? (
                <div className="mt-2 h-[250px] rounded-md border border-dashed border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex flex-col items-center justify-center px-4 text-center">
                  <p className="text-xs font-semibold text-[#131722] dark:text-[#D1D4DC]">
                    No reflections logged yet
                  </p>
                  <p className="mt-1 text-xs text-[#787B86] max-w-xs">
                    Add What Went Well or Mistake Notes to review your execution here.
                  </p>
                </div>
              ) : (
                reflections.map((t) => {
                  const eff = getEffectivePnl(t, feeMode);
                  const isWinReflection = t.status === 'win' || (eff !== null && eff > 0);
                  const pnlBadge =
                    eff === null || eff === 0
                      ? 'bg-[#F0F3FA] text-[#787B86] border-[#E0E3EB] dark:bg-[#2A2E39] dark:text-[#9598A1] dark:border-[#2A2E39]'
                      : eff > 0
                        ? 'bg-[#E6F5F2] text-[#089981] border-[#089981]/20 dark:bg-[#26A69A]/15 dark:text-[#26A69A] dark:border-[#26A69A]/30'
                        : 'bg-[#FDECEF] text-[#F23645] border-[#F23645]/20 dark:bg-[#F23645]/15 dark:text-[#F23645] dark:border-[#F23645]/30';

                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTrade(t)}
                      className={`w-full text-left py-3 px-2.5 hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]/40 transition-colors space-y-1.5 ${
                        isWinReflection
                          ? 'border-l-2 border-l-[#089981] dark:border-l-[#26A69A]'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-semibold text-[#131722] dark:text-[#D1D4DC] truncate">
                            {t.ticker || 'UNKNOWN'}
                          </span>
                          <span className="text-[11px] text-[#787B86] tabular-nums">
                            {t.visible_date || formatDate(t.created_at)}
                          </span>
                        </div>
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium tabular-nums ${pnlBadge}`}
                        >
                          {formatCurrency(eff)}
                        </span>
                      </div>

                      {t.what_went_well && (
                        <p className="text-xs text-[#131722] dark:text-[#D1D4DC] leading-relaxed line-clamp-2">
                          <span className="font-semibold text-[#089981] dark:text-[#26A69A]">
                            Well:{' '}
                          </span>
                          {t.what_went_well}
                        </p>
                      )}

                      {t.mistake_notes && (
                        <p className="text-xs text-[#787B86] leading-relaxed line-clamp-2">
                          <span className="font-semibold text-[#F23645]">Mistake: </span>
                          {t.mistake_notes}
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
        </div>
      )}

      {/* TAB 2: PLAYBOOK & TIMING */}
      {activeTab === 'playbook' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Playbook Leaderboard & Setup Health (6 cols) */}
        <div className="xl:col-span-6 bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
              Playbook Leaderboard
            </h2>
            <span className="text-[11px] text-[#787B86]">By setup_tag</span>
          </div>

          {playbookRows.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#787B86]">
              Log trades with setup tags to rank your playbook performance.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722]/60 text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
                    <th className="py-2 pl-4 pr-3">Setup</th>
                    <th className="py-2 px-2 text-right">Trades</th>
                    <th className="py-2 px-2 text-right">Win %</th>
                    <th className="py-2 px-2 text-right">Avg R:R</th>
                    <th className="py-2 px-2 text-right">PnL</th>
                    <th className="py-2 pl-2 pr-4 text-right">Health</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E0E3EB] dark:divide-[#2A2E39]">
                  {playbookRows.map((row) => {
                    const healthBadge =
                      row.health === 'Hot'
                        ? 'bg-[#E6F5F2] text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                        : row.health === 'Cooling'
                          ? 'bg-[#FEF3C7] text-[#B45309] dark:bg-[#F59E0B]/15 dark:text-[#FBBF24]'
                          : 'bg-[#F0F3FA] text-[#787B86] dark:bg-[#2A2E39] dark:text-[#9598A1]';

                    return (
                      <tr key={row.setup} className="hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]/40">
                        <td className="py-2.5 pl-4 pr-3 font-medium text-[#131722] dark:text-[#D1D4DC]">
                          {row.setup}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-[#787B86]">
                          {row.count}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                          {row.winRate !== null ? `${row.winRate.toFixed(0)}%` : '—'}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-[#787B86]">
                          {formatRatio(row.avgRR)}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right font-semibold tabular-nums ${
                            row.netPnl > 0
                              ? 'text-[#089981] dark:text-[#26A69A]'
                              : row.netPnl < 0
                                ? 'text-[#F23645]'
                                : 'text-[#787B86]'
                          }`}
                        >
                          {formatCurrency(row.netPnl)}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-right">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${healthBadge}`}
                          >
                            {row.health}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Hold-Time Comparison + Time-of-Day PnL Breakdown (6 cols) */}
        <div className="xl:col-span-6 grid grid-cols-1 gap-3">
          {/* Hold-Time Comparison */}
          <div className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-[#787B86]" />
                <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
                  Hold-Time Comparison
                </h2>
              </div>
              {holdStats.holdingLosersTooLong && (
                <span className="inline-flex items-center gap-1 rounded bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-2 py-0.5 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                  <AlertTriangle className="h-3 w-3" />
                  Holding losers &gt;1.5x longer
                </span>
              )}
            </div>

            {holdStats.avgWin === null && holdStats.avgLoss === null ? (
              <p className="text-xs text-[#787B86]">
                Add Hold Time (min) when logging trades to compare win vs. loss patience.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {(() => {
                  const maxHold = Math.max(holdStats.avgWin ?? 0, holdStats.avgLoss ?? 0, 1);
                  const winPct = ((holdStats.avgWin ?? 0) / maxHold) * 100;
                  const lossPct = ((holdStats.avgLoss ?? 0) / maxHold) * 100;
                  return (
                    <>
                      <div className="flex items-center gap-3">
                        <span className="w-24 text-[#787B86] shrink-0">Avg Win Hold</span>
                        <div className="flex-1 h-2.5 rounded bg-[#F0F3FA] dark:bg-[#131722] overflow-hidden">
                          <div
                            className="h-full bg-[#089981] dark:bg-[#26A69A]"
                            style={{ width: `${winPct}%` }}
                          />
                        </div>
                        <span className="w-14 text-right font-semibold tabular-nums text-[#089981] dark:text-[#26A69A]">
                          {formatHoldDuration(holdStats.avgWin)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="w-24 text-[#787B86] shrink-0">Avg Loss Hold</span>
                        <div className="flex-1 h-2.5 rounded bg-[#F0F3FA] dark:bg-[#131722] overflow-hidden">
                          <div
                            className="h-full bg-[#F23645]"
                            style={{ width: `${lossPct}%` }}
                          />
                        </div>
                        <span className="w-14 text-right font-semibold tabular-nums text-[#F23645]">
                          {formatHoldDuration(holdStats.avgLoss)}
                        </span>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Time-of-Day PnL Breakdown */}
          <div className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
                Time-of-Day PnL
              </h2>
              <span className="text-[11px] text-[#787B86]">Local hour</span>
            </div>

            {hourlyStats.length === 0 ? (
              <p className="text-xs text-[#787B86]">
                Close trades with PnL to reveal your best trading hours.
              </p>
            ) : (
              <div className="h-[140px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourlyStats} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="hourLabel"
                      tick={{ fill: tickColor, fontSize: 10 }}
                      axisLine={{ stroke: gridStroke }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: tickColor, fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                      tickFormatter={(v: number) => `$${v}`}
                    />
                    <ReferenceLine y={0} stroke={gridStroke} />
                    <Tooltip
                      cursor={{ fill: barCursorFill }}
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const h = payload[0].payload as HourStat;
                        return (
                          <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] px-3 py-2 text-xs space-y-1 shadow-sm">
                            <p className="font-semibold text-[#131722] dark:text-[#D1D4DC]">
                              {h.hourLabel}
                            </p>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-[#787B86]">PnL</span>
                              <span
                                className={`font-semibold tabular-nums ${
                                  h.pnl >= 0 ? 'text-[#089981] dark:text-[#26A69A]' : 'text-[#F23645]'
                                }`}
                              >
                                {formatCurrency(h.pnl)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-[#787B86]">Trades / WR</span>
                              <span className="font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                                {h.count} {h.winRate !== null ? `(${h.winRate}%)` : ''}
                              </span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="pnl" radius={[3, 3, 0, 0]} maxBarSize={24}>
                      {hourlyStats.map((entry) => (
                        <Cell
                          key={entry.hourLabel}
                          fill={entry.pnl >= 0 ? greenHex : '#F23645'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

          {/* 12-Week Calendar Heatmap */}
          <div className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
                12-Week Calendar Heatmap
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-[#787B86]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#089981] dark:bg-[#26A69A] inline-block" />
                  Net Win
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#F23645] inline-block" />
                  Net Loss
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#2962FF]/45 inline-block" />
                  Off-Day
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#F0F3FA] dark:bg-[#131722] border border-[#E0E3EB] dark:border-[#2A2E39] inline-block" />
                  No Activity
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto py-1">
              {calendarWeeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-1">
                  {week.map((day) => {
                    let cellClass =
                      'bg-[#F0F3FA] dark:bg-[#131722] border border-[#E0E3EB] dark:border-[#2A2E39]';
                    if (day.count > 0) {
                      cellClass =
                        day.pnl > 0
                          ? 'bg-[#089981] dark:bg-[#26A69A]'
                          : day.pnl < 0
                            ? 'bg-[#F23645]'
                            : 'bg-[#787B86]/60';
                    } else if (day.offDayReason) {
                      cellClass = 'bg-[#2962FF]/45';
                    }

                    const tooltipText =
                      day.count > 0
                        ? `${day.label}: ${day.count} ${day.count === 1 ? 'trade' : 'trades'} (${formatCurrency(day.pnl)})`
                        : day.offDayReason
                          ? `${day.label}: Off-Day (${day.offDayReason})`
                          : `${day.label}: No activity`;

                    return (
                      <span
                        key={day.key}
                        title={tooltipText}
                        className={`h-3 w-3 rounded-[2px] ${cellClass}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GALLERIES */}
      {activeTab === 'galleries' && (
        <GallerySection
          trades={trades}
          feeMode={feeMode}
          blurBalance={blurBalance}
          rOnlyMode={rOnlyMode}
          activeTab={galleryTab}
          onChangeTab={onChangeGalleryTab}
          onSelectTrade={onSelectTrade}
        />
      )}

      {/* TAB 4: FUN & SIM */}
      {activeTab === 'fun' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Trader Skill Tree (5 cols) */}
          <div className="xl:col-span-5 bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Swords className="h-4 w-4 text-[#089981] dark:text-[#26A69A]" />
                <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
                  Trader Skill Tree
                </h2>
              </div>
              <span className="text-[11px] text-[#787B86]">0–100 RPG Profile</span>
            </div>

            <div className="space-y-2.5">
              {skillTree.map((skill) => {
                const barColor =
                  skill.score >= 75
                    ? 'bg-[#089981] dark:bg-[#26A69A]'
                    : skill.score >= 45
                      ? 'bg-[#2962FF]'
                      : 'bg-[#F23645]';
                return (
                  <div key={skill.label} title={skill.hint} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#131722] dark:text-[#D1D4DC]">
                        {skill.label}
                      </span>
                      <span className="font-semibold tabular-nums text-[#787B86]">
                        {skill.score}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded bg-[#F0F3FA] dark:bg-[#131722] overflow-hidden">
                      <div
                        className={`h-full transition-all ${barColor}`}
                        style={{ width: `${skill.score}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* The Mirror (Inverse Habits) (4 cols) */}
          <div className="xl:col-span-4 bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FlipHorizontal2 className="h-4 w-4 text-[#2962FF]" />
                <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
                  The Mirror
                </h2>
              </div>
              <span className="text-[11px] text-[#787B86]">Inverse Habits</span>
            </div>

            {!mirrorStats ? (
              <p className="text-xs text-[#787B86]">
                Tag mistake patterns on trades to see what happens when you skip or invert your worst habit.
              </p>
            ) : (
              <div className="space-y-2.5 text-xs">
                <p className="text-[#787B86] leading-relaxed">
                  Worst habit: <strong className="text-[#F23645]">{mirrorStats.mistakeName}</strong>{' '}
                  ({mirrorStats.count}x,{' '}
                  <span className={`font-semibold tabular-nums ${blurClass}`}>
                    {formatCurrency(mirrorStats.impact)}
                  </span>
                  ).
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-[#787B86]">
                      If Skipped
                    </div>
                    <div
                      className={`mt-0.5 text-sm font-semibold tabular-nums ${blurClass} ${
                        mirrorStats.skipPnl >= 0
                          ? 'text-[#089981] dark:text-[#26A69A]'
                          : 'text-[#F23645]'
                      }`}
                    >
                      {formatCurrency(mirrorStats.skipPnl)}
                    </div>
                  </div>
                  <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-[#787B86]">
                      If Reversed
                    </div>
                    <div
                      className={`mt-0.5 text-sm font-semibold tabular-nums ${blurClass} ${
                        mirrorStats.reversePnl >= 0
                          ? 'text-[#089981] dark:text-[#26A69A]'
                          : 'text-[#F23645]'
                      }`}
                    >
                      {formatCurrency(mirrorStats.reversePnl)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Coin Flip Challenge (3 cols) */}
          <div className="xl:col-span-3 bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Dices className="h-4 w-4 text-[#089981] dark:text-[#26A69A]" />
                <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
                  Coin Flip Challenge
                </h2>
              </div>
            </div>

            {!coinFlipStats ? (
              <p className="text-xs text-[#787B86]">
                Close at least 3 trades with PnL to benchmark against 1,000 random 50/50 coin-flip traders.
              </p>
            ) : (
              <div className="space-y-2">
                <div className="text-2xl font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                  {coinFlipStats.percentile}th{' '}
                  <span className="text-xs font-normal text-[#787B86]">percentile</span>
                </div>
                <p className="text-xs text-[#787B86] leading-relaxed">
                  Better than{' '}
                  <strong
                    className={
                      coinFlipStats.percentile >= 50
                        ? 'text-[#089981] dark:text-[#26A69A]'
                        : 'text-[#F23645]'
                    }
                  >
                    {coinFlipStats.percentile}%
                  </strong>{' '}
                  of 1,000 random coin flips over {coinFlipStats.tradeCount} trades.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
