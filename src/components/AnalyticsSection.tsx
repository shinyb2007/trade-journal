import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar } from 'lucide-react';
import type { Trade } from '../types/trade';
import { formatCurrency, formatDate } from '../lib/format';

interface AnalyticsSectionProps {
  trades: Trade[];
  resolvedTheme: 'light' | 'dark';
  onSelectTrade: (trade: Trade) => void;
}

const CLOSED_STATUSES = new Set(['win', 'loss', 'breakeven']);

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
  cumPnl: number;
}

interface MistakeStat {
  name: string;
  count: number;
  pnlImpact: number;
}

export function AnalyticsSection({
  trades,
  resolvedTheme,
  onSelectTrade,
}: AnalyticsSectionProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [rightTab, setRightTab] = useState<'mistakes' | 'reflections'>('mistakes');

  const isDark = resolvedTheme === 'dark';
  const gridStroke = isDark ? '#2A2E39' : '#E0E3EB';
  const tickColor = isDark ? '#868993' : '#787B86';
  const yCategoryColor = isDark ? '#D1D4DC' : '#131722';
  const barCursorFill = isDark ? 'rgba(255,255,255,0.03)' : '#F8F9FD';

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

  const { equityData, netPnl, winRate, closedCount } = useMemo(() => {
    const closed = monthTrades
      .filter(
        (t) =>
          CLOSED_STATUSES.has(t.status) &&
          typeof t.pnl === 'number' &&
          Number.isFinite(t.pnl)
      )
      .sort((a, b) => {
        const da = getTradeDate(a)?.getTime() ?? 0;
        const db = getTradeDate(b)?.getTime() ?? 0;
        if (da !== db) return da - db;
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      });

    let running = 0;
    const points: EquityPoint[] = closed.map((t, idx) => {
      const pnlVal = t.pnl ?? 0;
      running += pnlVal;
      const d = getTradeDate(t);
      const shortDate = d
        ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : `#${idx + 1}`;
      return {
        index: idx + 1,
        label: shortDate,
        fullDate: t.visible_date || formatDate(t.created_at),
        ticker: t.ticker || 'TRADE',
        tradePnl: pnlVal,
        cumPnl: Number(running.toFixed(2)),
      };
    });

    const wins = closed.filter((t) => t.status === 'win').length;
    const losses = closed.filter((t) => t.status === 'loss').length;
    const decided = wins + losses;

    return {
      equityData: points,
      netPnl: running,
      winRate: decided > 0 ? (wins / decided) * 100 : null,
      closedCount: closed.length,
    };
  }, [monthTrades]);

  const mistakeStats = useMemo<MistakeStat[]>(() => {
    const map = new Map<string, { count: number; pnlImpact: number }>();
    for (const t of monthTrades) {
      if (!Array.isArray(t.mistake_tags) || t.mistake_tags.length === 0) continue;
      const pnlVal = typeof t.pnl === 'number' && Number.isFinite(t.pnl) ? t.pnl : 0;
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
  }, [monthTrades]);

  const reflections = useMemo(() => {
    return monthTrades
      .filter(
        (t) =>
          (t.what_went_well && t.what_went_well.trim() !== '') ||
          (t.mistake_notes && t.mistake_notes.trim() !== '')
      )
      .slice(0, 8);
  }, [monthTrades]);

  const equityStroke =
    netPnl < 0 ? '#F23645' : isDark ? '#26A69A' : '#089981';

  return (
    <section id="analytics-section" className="grid grid-cols-1 xl:grid-cols-12 gap-3">
      {/* Left: Month-Wise Equity Curve (7 cols) */}
      <div className="xl:col-span-7 bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-4 sm:p-5 flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39]">
          <div>
            <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
              Equity Curve
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#787B86]">
              <span>
                Net PnL:{' '}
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

          <div className="flex items-center gap-1.5 self-start sm:self-center">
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

        <div className="mt-4 h-[250px] w-full">
          {equityData.length === 0 ? (
            <div className="h-full rounded-md border border-dashed border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex flex-col items-center justify-center px-4 text-center">
              <p className="text-xs font-semibold text-[#131722] dark:text-[#D1D4DC]">
                No closed trades with PnL{' '}
                {selectedMonth === 'all' ? 'yet' : `in ${formatMonthLabel(selectedMonth)}`}
              </p>
              <p className="mt-1 text-xs text-[#787B86] max-w-xs">
                Mark trades as Win, Loss, or Breakeven and enter PnL in the edit drawer to plot your equity curve.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="tvEquityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={equityStroke} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={equityStroke} stopOpacity={0.01} />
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
                              p.tradePnl >= 0
                                ? 'text-[#089981] dark:text-[#26A69A]'
                                : 'text-[#F23645]'
                            }`}
                          >
                            {formatCurrency(p.tradePnl)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4 pt-1 border-t border-[#E0E3EB] dark:border-[#2A2E39]">
                          <span className="text-[#787B86]">Cumulative</span>
                          <span className="font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                            {formatCurrency(p.cumPnl)}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cumPnl"
                  stroke={equityStroke}
                  strokeWidth={2}
                  fill="url(#tvEquityFill)"
                  activeDot={{
                    r: 4,
                    fill: equityStroke,
                    stroke: isDark ? '#1E222D' : '#FFFFFF',
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Right: Mistake Breakdown & Reflections Feed (5 cols) */}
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
                  Tag mistakes like FOMO or Moved SL in any trade&apos;s edit drawer to see frequency and PnL impact.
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
                  Add What Went Well or Mistake Notes in the trade drawer to review your execution here.
                </p>
              </div>
            ) : (
              reflections.map((t) => {
                const isWinReflection = t.status === 'win' || (t.pnl !== null && t.pnl > 0);
                const pnlBadge =
                  t.pnl === null || t.pnl === 0
                    ? 'bg-[#F0F3FA] text-[#787B86] border-[#E0E3EB] dark:bg-[#2A2E39] dark:text-[#9598A1] dark:border-[#2A2E39]'
                    : t.pnl > 0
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
                        {formatCurrency(t.pnl)}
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
    </section>
  );
}
