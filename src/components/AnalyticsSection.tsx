import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Calendar, MessageSquareQuote, TrendingUp } from 'lucide-react';
import type { Trade } from '../types/trade';
import { formatCurrency, formatDate } from '../lib/format';

interface AnalyticsSectionProps {
  trades: Trade[];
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

export function AnalyticsSection({ trades, onSelectTrade }: AnalyticsSectionProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [rightTab, setRightTab] = useState<'mistakes' | 'reflections'>('mistakes');

  // Available months from all trades
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const t of trades) {
      const key = getMonthKey(t);
      if (key) set.add(key);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [trades]);

  // Trades filtered by selected month
  const monthTrades = useMemo(() => {
    if (selectedMonth === 'all') return trades;
    return trades.filter((t) => getMonthKey(t) === selectedMonth);
  }, [trades, selectedMonth]);

  // Closed trades with numeric PnL for Equity Curve & month header stats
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

  // Mistake frequency + total PnL impact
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

  // Recent reflections feed (what_went_well or mistake_notes)
  const reflections = useMemo(() => {
    return monthTrades
      .filter(
        (t) =>
          (t.what_went_well && t.what_went_well.trim() !== '') ||
          (t.mistake_notes && t.mistake_notes.trim() !== '')
      )
      .slice(0, 8);
  }, [monthTrades]);

  const strokeColor = netPnl < 0 ? '#F43F5E' : '#C8F135';
  const gradientId = netPnl < 0 ? 'equityGradLoss' : 'equityGradWin';

  return (
    <section
      id="analytics-section"
      className="grid grid-cols-1 xl:grid-cols-12 gap-4"
    >
      {/* Left: Month-Wise Equity Curve (7 cols) */}
      <div className="xl:col-span-7 bento-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-white/5">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#C8F135]" />
              <h2 className="text-base font-bold text-slate-100">Equity Curve</h2>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <span className="text-slate-400">
                Net PnL:{' '}
                <strong
                  className={`font-mono tabular-nums ${
                    closedCount === 0
                      ? 'text-slate-300'
                      : netPnl > 0
                        ? 'text-[#C8F135]'
                        : netPnl < 0
                          ? 'text-rose-400'
                          : 'text-slate-200'
                  }`}
                >
                  {closedCount > 0 ? formatCurrency(netPnl) : '—'}
                </strong>
              </span>
              <span className="text-slate-400">
                Win Rate:{' '}
                <strong className="font-mono tabular-nums text-slate-200">
                  {winRate !== null ? `${winRate.toFixed(1)}%` : '—'}
                </strong>
              </span>
              <span className="text-slate-400">
                Closed:{' '}
                <strong className="font-mono tabular-nums text-slate-200">{closedCount}</strong>
              </span>
            </div>
          </div>

          {/* Month Selector */}
          <div className="flex items-center gap-2 self-start sm:self-center">
            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <select
              aria-label="Filter analytics by month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-full border border-white/10 bg-[#0D0F12] px-3.5 py-1.5 text-xs font-semibold text-slate-200 focus:border-[#C8F135]/60 focus:outline-none cursor-pointer"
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

        <div className="mt-5 h-[260px] w-full">
          {equityData.length === 0 ? (
            <div className="h-full rounded-2xl border border-dashed border-white/10 bg-[#0D0F12]/50 flex flex-col items-center justify-center px-4 text-center">
              <TrendingUp className="h-6 w-6 text-slate-600 mb-2" />
              <p className="text-xs font-semibold text-slate-300">
                No closed trades with PnL {selectedMonth === 'all' ? 'yet' : `in ${formatMonthLabel(selectedMonth)}`}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 max-w-xs">
                Mark trades as Win, Loss, or Breakeven and add a PnL value in the edit drawer to plot your equity curve.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="equityGradWin" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C8F135" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#C8F135" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="equityGradLoss" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F43F5E" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#F43F5E" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={20}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  tickFormatter={(v: number) => `$${v}`}
                />
                <ReferenceLine y={0} stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const p = payload[0].payload as EquityPoint;
                    return (
                      <div className="rounded-2xl border border-white/10 bg-[#0D0F12]/95 px-3.5 py-2.5 shadow-xl text-xs space-y-1">
                        <div className="flex items-center justify-between gap-4">
                          <span className="font-bold text-slate-100">{p.ticker}</span>
                          <span className="font-mono text-[11px] text-slate-400">{p.fullDate}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-slate-400">Trade PnL</span>
                          <span
                            className={`font-mono font-bold tabular-nums ${
                              p.tradePnl >= 0 ? 'text-[#C8F135]' : 'text-rose-400'
                            }`}
                          >
                            {formatCurrency(p.tradePnl)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4 pt-1 border-t border-white/10">
                          <span className="text-slate-400">Cumulative</span>
                          <span className="font-mono font-bold tabular-nums text-slate-100">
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
                  stroke={strokeColor}
                  strokeWidth={2.5}
                  fill={`url(#${gradientId})`}
                  activeDot={{ r: 5, fill: strokeColor, stroke: '#0D0F12', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Right: Mistake Breakdown & Reflections Feed (5 cols) */}
      <div className="xl:col-span-5 bento-card rounded-3xl p-5 sm:p-6 flex flex-col">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            {rightTab === 'mistakes' ? (
              <AlertTriangle className="h-4 w-4 text-rose-400" />
            ) : (
              <MessageSquareQuote className="h-4 w-4 text-[#C8F135]" />
            )}
            <h2 className="text-base font-bold text-slate-100">
              {rightTab === 'mistakes' ? 'Mistake Breakdown' : 'Recent Reflections'}
            </h2>
          </div>

          <div className="inline-flex rounded-full bg-[#0D0F12] p-1 border border-white/5">
            <button
              type="button"
              onClick={() => setRightTab('mistakes')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                rightTab === 'mistakes'
                  ? 'bg-[#C8F135] text-[#0B0D0E]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Mistakes
            </button>
            <button
              type="button"
              onClick={() => setRightTab('reflections')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                rightTab === 'reflections'
                  ? 'bg-[#C8F135] text-[#0B0D0E]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Reflections
            </button>
          </div>
        </div>

        {rightTab === 'mistakes' ? (
          <div className="mt-5 flex-1 min-h-[260px]">
            {mistakeStats.length === 0 ? (
              <div className="h-[260px] rounded-2xl border border-dashed border-white/10 bg-[#0D0F12]/50 flex flex-col items-center justify-center px-4 text-center">
                <AlertTriangle className="h-6 w-6 text-slate-600 mb-2" />
                <p className="text-xs font-semibold text-slate-300">No mistakes tagged yet</p>
                <p className="mt-1 text-[11px] text-slate-500 max-w-xs">
                  Tag mistakes like FOMO or Moved SL inside any trade&apos;s edit drawer to track their frequency and PnL cost.
                </p>
              </div>
            ) : (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={mistakeStats}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={96}
                      tick={{ fill: '#cbd5e1', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const m = payload[0].payload as MistakeStat;
                        return (
                          <div className="rounded-2xl border border-white/10 bg-[#0D0F12]/95 px-3.5 py-2.5 shadow-xl text-xs space-y-1">
                            <p className="font-bold text-slate-100">{m.name}</p>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-400">Occurrences</span>
                              <span className="font-mono font-bold text-slate-100">{m.count}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-400">PnL Impact</span>
                              <span
                                className={`font-mono font-bold tabular-nums ${
                                  m.pnlImpact >= 0 ? 'text-[#C8F135]' : 'text-rose-400'
                                }`}
                              >
                                {formatCurrency(m.pnlImpact)}
                              </span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="count" radius={[0, 8, 8, 0]} maxBarSize={22}>
                      {mistakeStats.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={entry.pnlImpact < 0 ? '#F43F5E' : idx === 0 ? '#F59E0B' : '#94A3B8'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 flex-1 max-h-[268px] overflow-y-auto space-y-2.5 pr-1">
            {reflections.length === 0 ? (
              <div className="h-[260px] rounded-2xl border border-dashed border-white/10 bg-[#0D0F12]/50 flex flex-col items-center justify-center px-4 text-center">
                <MessageSquareQuote className="h-6 w-6 text-slate-600 mb-2" />
                <p className="text-xs font-semibold text-slate-300">No reflections logged yet</p>
                <p className="mt-1 text-[11px] text-slate-500 max-w-xs">
                  Add What Went Well or Mistake Notes in the trade drawer to review your execution patterns here.
                </p>
              </div>
            ) : (
              reflections.map((t) => {
                const pnlColor =
                  t.pnl === null || t.pnl === 0
                    ? 'bg-white/5 text-slate-300 border-white/10'
                    : t.pnl > 0
                      ? 'bg-[#C8F135]/15 text-[#C8F135] border-[#C8F135]/30'
                      : 'bg-rose-500/15 text-rose-300 border-rose-500/30';

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTrade(t)}
                    className="w-full text-left rounded-2xl border border-white/5 bg-[#0D0F12] hover:border-white/15 p-3.5 transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-bold text-slate-100 truncate">
                          {t.ticker || 'UNKNOWN'}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {t.visible_date || formatDate(t.created_at)}
                        </span>
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-mono font-bold tabular-nums ${pnlColor}`}
                      >
                        {formatCurrency(t.pnl)}
                      </span>
                    </div>

                    {t.what_went_well && (
                      <p className="text-xs text-emerald-300/90 leading-relaxed line-clamp-2">
                        <span className="font-semibold text-[#C8F135]">+ </span>
                        {t.what_went_well}
                      </p>
                    )}

                    {t.mistake_notes && (
                      <p className="text-xs text-rose-300/90 leading-relaxed line-clamp-2">
                        <span className="font-semibold text-rose-400">− </span>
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
