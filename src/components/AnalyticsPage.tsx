import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { FeeMode } from '../lib/storage';
import {
  formatRMultiple,
  getEffectivePnl,
  getTradeDayKey,
  getTradeRValue,
  toLocalDayKey,
} from '../lib/analytics';
import { formatCurrency } from '../lib/format';
import type { Trade } from '../types/trade';
import { EdgeBreakdownSections } from './EdgeBreakdownSections';
import { InfoHint } from './InfoHint';

interface AnalyticsPageProps {
  trades: Trade[];
  feeMode: FeeMode;
  blurBalance: boolean;
  rOnlyMode: boolean;
  onSelectTrade: (trade: Trade) => void;
}

type RangeFilter = 'all' | '30d' | '7d';
type Granularity = 'weekly' | 'monthly';
type BreakdownTab = 'outcome' | 'setups' | 'direction';

const CARD_SURFACE =
  'bg-white dark:bg-[#121418] border border-[#E5E7EB] dark:border-white/[0.07] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.04)]';

const INNER_TILE =
  'bg-[#F9FAFB] dark:bg-white/[0.025] border border-[#E5E7EB] dark:border-white/[0.06] rounded-lg';

const PIE_COLORS = ['#10B981', '#EF4444', '#F59E0B', '#3B82F6', '#8B5CF6', '#EC4899'];

function getWeekStartKey(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const day = dt.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return toLocalDayKey(dt);
}

export function AnalyticsPage({
  trades,
  feeMode,
  blurBalance,
  rOnlyMode,
}: AnalyticsPageProps) {
  const [range, setRange] = useState<RangeFilter>('all');
  const [granularity, setGranularity] = useState<Granularity>('weekly');
  const [breakdownTab, setBreakdownTab] = useState<BreakdownTab>('outcome');
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const filteredTrades = useMemo(() => {
    if (range === 'all') return trades;
    const days = range === '7d' ? 7 : 30;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return trades.filter((t) => {
      const ts = new Date(t.visible_date || t.created_at).getTime();
      return Number.isFinite(ts) && ts >= cutoff;
    });
  }, [trades, range]);

  const sortedTrades = useMemo(() => {
    return [...filteredTrades].sort(
      (a, b) =>
        new Date(a.visible_date || a.created_at).getTime() -
        new Date(b.visible_date || b.created_at).getTime()
    );
  }, [filteredTrades]);

  const stats = useMemo(() => {
    let totalPnl = 0;
    let grossWin = 0;
    let grossLoss = 0;
    let wins = 0;
    let losses = 0;
    let breakevens = 0;
    let opens = 0;
    let longs = 0;
    let shorts = 0;
    const rValues: number[] = [];

    for (const t of sortedTrades) {
      if (t.status === 'win') wins += 1;
      else if (t.status === 'loss') losses += 1;
      else if (t.status === 'breakeven') breakevens += 1;
      else if (t.status === 'open') opens += 1;

      if (t.direction?.toLowerCase() === 'long') longs += 1;
      else if (t.direction?.toLowerCase() === 'short') shorts += 1;

      const r = getTradeRValue(t);
      if (r !== null) rValues.push(r);

      const pnl = getEffectivePnl(t, feeMode);
      if (pnl !== null) {
        totalPnl += pnl;
        if (pnl > 0) grossWin += pnl;
        if (pnl < 0) grossLoss += Math.abs(pnl);
      }
    }

    const decided = wins + losses;
    const winRate = decided > 0 ? (wins / decided) * 100 : 0;
    const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0;
    const avgR = rValues.length > 0 ? rValues.reduce((a, b) => a + b, 0) / rValues.length : null;
    const expectancy = decided > 0 ? totalPnl / decided : 0;

    return {
      totalPnl,
      winRate,
      profitFactor,
      avgR,
      expectancy,
      wins,
      losses,
      breakevens,
      opens,
      longs,
      shorts,
      totalCount: sortedTrades.length,
    };
  }, [sortedTrades, feeMode]);

  const equityData = useMemo(() => {
    let cumulative = 0;
    const points = sortedTrades
      .filter((t) => getEffectivePnl(t, feeMode) !== null)
      .map((t, i) => {
        const pnl = getEffectivePnl(t, feeMode) ?? 0;
        cumulative += pnl;
        const day = getTradeDayKey(t);
        return {
          index: i + 1,
          label: day ?? `#${i + 1}`,
          equity: Number(cumulative.toFixed(2)),
        };
      });
    return points.length === 1 ? [{ index: 0, label: 'Start', equity: 0 }, ...points] : points;
  }, [sortedTrades, feeMode]);

  const periodBarData = useMemo(() => {
    const map = new Map<string, { label: string; pnl: number; count: number }>();
    for (const t of sortedTrades) {
      const pnl = getEffectivePnl(t, feeMode);
      if (pnl === null) continue;
      const day = getTradeDayKey(t);
      if (!day) continue;
      const key = granularity === 'weekly' ? getWeekStartKey(day) : day.slice(0, 7);
      const prev = map.get(key) ?? { label: key, pnl: 0, count: 0 };
      prev.pnl += pnl;
      prev.count += 1;
      map.set(key, prev);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => ({
        ...val,
        pnl: Number(val.pnl.toFixed(2)),
      }));
  }, [sortedTrades, feeMode, granularity]);

  const activeBreakdownData = useMemo(() => {
    if (breakdownTab === 'outcome') {
      return [
        { name: 'Win', value: stats.wins, color: '#10B981' },
        { name: 'Loss', value: stats.losses, color: '#EF4444' },
        { name: 'Breakeven', value: stats.breakevens, color: '#F59E0B' },
        { name: 'Open', value: stats.opens, color: '#3B82F6' },
      ].filter((d) => d.value > 0);
    }
    if (breakdownTab === 'direction') {
      return [
        { name: 'Long', value: stats.longs, color: '#10B981' },
        { name: 'Short', value: stats.shorts, color: '#EF4444' },
      ].filter((d) => d.value > 0);
    }
    const counts = new Map<string, number>();
    for (const t of sortedTrades) {
      const setup = t.setup_tag?.trim() || 'Untagged';
      counts.set(setup, (counts.get(setup) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, value], idx) => ({
        name,
        value,
        color: PIE_COLORS[idx % PIE_COLORS.length],
      }));
  }, [breakdownTab, stats, sortedTrades]);

  const dailyMap = useMemo(() => {
    const map = new Map<string, { pnl: number; count: number }>();
    for (const t of trades) {
      const day = getTradeDayKey(t);
      if (!day) continue;
      const pnl = getEffectivePnl(t, feeMode) ?? 0;
      const prev = map.get(day) ?? { pnl: 0, count: 0 };
      prev.pnl += pnl;
      prev.count += 1;
      map.set(day, prev);
    }
    return map;
  }, [trades, feeMode]);

  const calendarCells = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; key: string | null }> = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push({ day: null, key: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, key });
    }
    return cells;
  }, [calMonth]);

  const maskMoney = (v: number | null) => {
    if (blurBalance) return '••••';
    if (rOnlyMode) return '—';
    return formatCurrency(v);
  };

  const totalBreakdown = activeBreakdownData.reduce((acc, d) => acc + d.value, 0);

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-[#111827] dark:text-[#F4F4F5]">
          Analytics
        </h1>

        <div className="inline-flex items-center rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-white dark:bg-[#121418] p-0.5 shadow-sm self-start">
          {(
            [
              { id: 'all', label: 'All Time' },
              { id: '30d', label: '30 Days' },
              { id: '7d', label: '7 Days' },
            ] as { id: RangeFilter; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                range === item.id
                  ? 'bg-[#111827] text-white dark:bg-white/[0.1] dark:text-white'
                  : 'text-[#6B7280] dark:text-[#8E929C] hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top 3-Column KPI Strip (Inspired by Leads / Conversion Rate / CLV) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <DepthKpiCard
          title="Trades Logged"
          value={String(stats.totalCount)}
          context={`${stats.wins}W · ${stats.losses}L`}
          positive={stats.totalPnl >= 0}
          badgeText={stats.avgR !== null ? formatRMultiple(stats.avgR) : '—'}
          shows="Total number of trades you've recorded."
          doesnt="Tell you whether those trades made money."
        />
        <DepthKpiCard
          title="Win Rate"
          value={`${stats.winRate.toFixed(1)}%`}
          context="decided setups"
          positive={stats.winRate >= 50}
          badgeText={`${stats.wins}/${stats.wins + stats.losses}`}
          shows="How often your closed trades end in a profit."
          doesnt="Mean you're profitable if your losses are bigger than your wins."
        />
        <DepthKpiCard
          title="Profit Factor"
          value={stats.profitFactor === Infinity ? '∞' : stats.profitFactor.toFixed(2)}
          context={`Avg ${maskMoney(stats.expectancy)}/trade`}
          positive={stats.profitFactor >= 1}
          badgeText={stats.profitFactor >= 1 ? 'Positive' : 'Negative'}
          shows="How much you make for every $1 you lose (above 1.0 is profitable)."
          doesnt="Show how long your losing streaks can get."
        />
      </div>

      {/* Hero Chart Card: Equity Growth Over Time */}
      <div className={`${CARD_SURFACE} p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#8E929C]">
              <span>Equity over time</span>
              <InfoHint
                shows="Your total profit or loss growing across closed trades."
                doesnt="Include open trades that haven't closed yet."
              />
            </div>
            <div className="mt-1 text-2xl sm:text-[28px] font-semibold tracking-tight tabular-nums text-[#111827] dark:text-[#F4F4F5]">
              {maskMoney(stats.totalPnl)}
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${
              stats.totalPnl >= 0
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
            }`}
          >
            {stats.totalPnl >= 0 ? (
              <ArrowUpRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5" />
            )}
            <span>{stats.wins + stats.losses} closed trades</span>
          </div>
        </div>

        {equityData.length === 0 ? (
          <EmptyState message="Log closed trades with PnL to see your equity curve." />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityData}>
                <defs>
                  <linearGradient id="monochromeEq" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#9CA3AF" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#9CA3AF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="currentColor"
                  className="text-[#E5E7EB] dark:text-white/[0.06]"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#71717A' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#71717A' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#181A20',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#F4F4F5',
                  }}
                  formatter={(val: unknown) => [maskMoney(Number(val)), 'Equity']}
                />
                <Area
                  type="monotone"
                  dataKey="equity"
                  stroke="#9CA3AF"
                  strokeWidth={1.75}
                  fill="url(#monochromeEq)"
                  isAnimationActive={true}
                  animationDuration={700}
                  animationEasing="ease-out"
                  dot={(props: { cx?: number; cy?: number; index?: number }) => {
                    if (
                      props.cx == null ||
                      props.cy == null ||
                      props.index !== equityData.length - 1
                    ) {
                      return <g key={`empty-${props.index}`} />;
                    }
                    const color = stats.totalPnl >= 0 ? '#10B981' : '#EF4444';
                    return (
                      <g key="live-eq-dot">
                        <circle cx={props.cx} cy={props.cy} r={5} fill={color} opacity={0.35}>
                          <animate
                            attributeName="r"
                            values="4;12;4"
                            dur="2.4s"
                            repeatCount="indefinite"
                          />
                          <animate
                            attributeName="opacity"
                            values="0.45;0;0.45"
                            dur="2.4s"
                            repeatCount="indefinite"
                          />
                        </circle>
                        <circle cx={props.cx} cy={props.cy} r={3.5} fill={color} stroke="#FFFFFF" strokeWidth={1.5} />
                      </g>
                    );
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Appended Edge Breakdown Sections */}
      <EdgeBreakdownSections
        trades={sortedTrades}
        feeMode={feeMode}
        blurBalance={blurBalance}
      />

      {/* Bottom 2-Column Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left Card: Trade Breakdown (Segmented Bar + Tiles + Pie) */}
        <div className={`${CARD_SURFACE} p-5 flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F4F4F5]">
                Trade Breakdown
              </h3>
            </div>

            {/* Underline Tabs */}
            <div className="flex items-center gap-6 border-b border-[#E5E7EB] dark:border-white/[0.06] mb-4">
              {(
                [
                  { id: 'outcome', label: 'Outcome' },
                  { id: 'setups', label: 'Setups' },
                  { id: 'direction', label: 'Direction' },
                ] as { id: BreakdownTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBreakdownTab(tab.id)}
                  className={`pb-2.5 text-xs font-medium border-b-2 -mb-px transition-colors ${
                    breakdownTab === tab.id
                      ? 'border-[#111827] dark:border-white text-[#111827] dark:text-white'
                      : 'border-transparent text-[#6B7280] dark:text-[#8E929C] hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeBreakdownData.length === 0 ? (
              <EmptyState message="No trades match this breakdown yet." />
            ) : (
              <>
                {/* Segmented Progress Bar */}
                <div className="h-2 w-full rounded-full overflow-hidden flex gap-0.5 mb-4 bg-[#F3F4F6] dark:bg-white/[0.04]">
                  {activeBreakdownData.map((item) => (
                    <div
                      key={item.name}
                      style={{
                        width: `${totalBreakdown > 0 ? (item.value / totalBreakdown) * 100 : 0}%`,
                        backgroundColor: item.color,
                      }}
                      className="h-full rounded-full"
                    />
                  ))}
                </div>

                {/* Frosted Radial Pie + Nested Depth Tiles */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-5 flex items-center justify-center py-1">
                    <FrostedPieChart data={activeBreakdownData} total={totalBreakdown} />
                  </div>

                  <div className="sm:col-span-7 grid grid-cols-2 gap-2.5">
                    {activeBreakdownData.map((item) => (
                      <div key={item.name} className={`${INNER_TILE} p-3`}>
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6B7280] dark:text-[#8E929C]">
                          <span
                            className="h-1.5 w-3 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="truncate">{item.name}</span>
                        </div>
                        <div className="mt-1.5 text-lg font-semibold tabular-nums text-[#111827] dark:text-[#F4F4F5]">
                          {item.value}{' '}
                          <span className="text-xs font-normal text-[#6B7280] dark:text-[#8E929C]">
                            trades
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Card: Weekly & Monthly PnL */}
        <div className={`${CARD_SURFACE} p-5 flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F4F4F5]">
                {granularity === 'weekly' ? 'Weekly Performance' : 'Monthly Performance'}
              </h3>

              <div className="inline-flex rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-white/[0.03] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setGranularity('weekly')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    granularity === 'weekly'
                      ? 'bg-white dark:bg-white/[0.1] text-[#111827] dark:text-white shadow-sm'
                      : 'text-[#6B7280] dark:text-[#8E929C]'
                  }`}
                >
                  Weekly
                </button>
                <button
                  type="button"
                  onClick={() => setGranularity('monthly')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    granularity === 'monthly'
                      ? 'bg-white dark:bg-white/[0.1] text-[#111827] dark:text-white shadow-sm'
                      : 'text-[#6B7280] dark:text-[#8E929C]'
                  }`}
                >
                  Monthly
                </button>
              </div>
            </div>

            <div className="mb-4 flex items-baseline gap-2.5">
              <span className="text-2xl font-semibold tracking-tight tabular-nums text-[#111827] dark:text-[#F4F4F5]">
                {maskMoney(stats.totalPnl)}
              </span>
              <span className="text-xs text-[#6B7280] dark:text-[#8E929C]">
                across {periodBarData.length} {granularity === 'weekly' ? 'weeks' : 'months'}
              </span>
            </div>
          </div>

          {periodBarData.length === 0 ? (
            <EmptyState message="No closed PnL data for this period yet." />
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={periodBarData}>
                  <CartesianGrid
                    vertical={false}
                    stroke="currentColor"
                    className="text-[#E5E7EB] dark:text-white/[0.06]"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#71717A' }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#71717A' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                    contentStyle={{
                      backgroundColor: '#181A20',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 10,
                      fontSize: 12,
                      color: '#F4F4F5',
                    }}
                    formatter={(val: unknown) => [maskMoney(Number(val)), 'PnL']}
                  />
                  <Bar
                    dataKey="pnl"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={true}
                    animationDuration={600}
                    animationEasing="ease-out"
                  >
                    {periodBarData.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={entry.pnl >= 0 ? '#10B981' : '#EF4444'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Monthly Trading Calendar */}
      <div className={`${CARD_SURFACE} p-4 sm:p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-4">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-[#6B7280] dark:text-[#8E929C]" />
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F4F4F5]">
              Trading Calendar
            </h3>
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                setCalMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
              }
              className="rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] p-1.5 text-[#6B7280] dark:text-[#8E929C] hover:text-[#111827] dark:hover:text-white transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-[#111827] dark:text-[#F4F4F5] min-w-[110px] text-center">
              {calMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              onClick={() =>
                setCalMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
              }
              className="rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] p-1.5 text-[#6B7280] dark:text-[#8E929C] hover:text-[#111827] dark:hover:text-white transition-colors"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto -mx-1 px-1">
          <div className="min-w-[460px] sm:min-w-0">
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-[11px] font-medium text-[#6B7280] dark:text-[#8E929C] mb-1.5">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {calendarCells.map((cell, idx) => {
                if (!cell.day || !cell.key) {
                  return <div key={idx} className="h-16 sm:h-20 rounded-lg bg-transparent" />;
                }
                const info = dailyMap.get(cell.key);
                const hasTrades = Boolean(info && info.count > 0);
                const isGreen = Boolean(info && info.pnl > 0);
                const isRed = Boolean(info && info.pnl < 0);

                return (
                  <div
                    key={cell.key}
                    className={`h-16 sm:h-20 rounded-lg border p-1.5 sm:p-2 flex flex-col justify-between text-left transition-colors ${
                      isGreen
                        ? 'border-emerald-500/30 bg-emerald-500/[0.07]'
                        : isRed
                          ? 'border-rose-500/30 bg-rose-500/[0.07]'
                          : 'border-[#E5E7EB] dark:border-white/[0.06] bg-[#F9FAFB] dark:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[#6B7280] dark:text-[#8E929C] tabular-nums">
                        {cell.day}
                      </span>
                      {hasTrades && (
                        <span className="text-[10px] text-[#6B7280] dark:text-[#8E929C] tabular-nums">
                          {info!.count}t
                        </span>
                      )}
                    </div>
                    {hasTrades && (
                      <div
                        className={`text-[11px] font-semibold tabular-nums truncate ${
                          isGreen
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isRed
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-[#6B7280] dark:text-[#8E929C]'
                        }`}
                      >
                        {maskMoney(info!.pnl)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DepthKpiCard({
  title,
  value,
  context,
  positive,
  badgeText,
  shows,
  doesnt,
}: {
  title: string;
  value: string;
  context: string;
  positive: boolean;
  badgeText: string;
  shows: string;
  doesnt: string;
}) {
  return (
    <div className={`${CARD_SURFACE} p-4 sm:p-5`}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#8E929C]">
          <span>{title}</span>
          <InfoHint shows={shows} doesnt={doesnt} />
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${
            positive
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
          }`}
        >
          {positive ? (
            <ArrowUpRight className="h-3 w-3" />
          ) : (
            <ArrowDownRight className="h-3 w-3" />
          )}
          {badgeText}
        </span>
      </div>

      <div className="mt-3 flex items-baseline gap-2.5">
        <span className="text-2xl font-semibold tracking-tight tabular-nums text-[#111827] dark:text-[#F4F4F5]">
          {value}
        </span>
        <span className="text-xs text-[#6B7280] dark:text-[#8E929C] truncate">{context}</span>
      </div>
    </div>
  );
}

function FrostedPieChart({
  data,
  total,
}: {
  data: Array<{ name: string; value: number; color: string }>;
  total: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const cx = 100;
  const cy = 100;
  const r = 78;
  const innerR = 46;
  const gapDeg = data.length > 1 ? 5 : 0;

  let currentAngle = -90;
  const slices = data.map((item, idx) => {
    const pct = total > 0 ? item.value / total : 0;
    const rawSweep = pct * 360;
    const rawStartAngle = currentAngle;
    const rawEndAngle = rawStartAngle + rawSweep;

    const sweep = Math.max(0, rawSweep - gapDeg);
    const startAngle = rawStartAngle + gapDeg / 2;
    const endAngle = startAngle + sweep;
    const midAngle = startAngle + sweep / 2;
    currentAngle += rawSweep;

    const rad = (deg: number) => (deg * Math.PI) / 180;
    const x1 = cx + r * Math.cos(rad(startAngle));
    const y1 = cy + r * Math.sin(rad(startAngle));
    const x2 = cx + r * Math.cos(rad(endAngle));
    const y2 = cy + r * Math.sin(rad(endAngle));
    const largeArc = sweep > 180 ? 1 : 0;

    const d =
      pct >= 0.999
        ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
        : `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    const ix1 = cx + innerR * Math.cos(rad(rawStartAngle));
    const iy1 = cy + innerR * Math.sin(rad(rawStartAngle));
    const ix2 = cx + innerR * Math.cos(rad(rawEndAngle));
    const iy2 = cy + innerR * Math.sin(rad(rawEndAngle));
    const innerLargeArc = rawSweep > 180 ? 1 : 0;
    const innerD =
      pct >= 0.999
        ? `M ${cx} ${cy - innerR} A ${innerR} ${innerR} 0 1 1 ${cx - 0.01} ${cy - innerR} Z`
        : `M ${cx} ${cy} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 ${innerLargeArc} 1 ${ix2} ${iy2} Z`;

    const baseOffset = data.length > 1 ? (pct < 0.4 ? 10 : 3) : 0;
    const offsetDist = hoveredIdx === idx ? baseOffset + 5 : baseOffset;
    const dx = offsetDist * Math.cos(rad(midAngle));
    const dy = offsetDist * Math.sin(rad(midAngle));

    const labelDist = r * 0.52;
    const lx = cx + labelDist * Math.cos(rad(midAngle));
    const ly = cy + labelDist * Math.sin(rad(midAngle));

    return {
      ...item,
      idx,
      pct: Math.round(pct * 100),
      d,
      innerD,
      dx,
      dy,
      lx,
      ly,
      showLabel: pct >= 0.12,
    };
  });

  return (
    <svg viewBox="0 0 200 200" className="w-48 h-48 overflow-visible select-none">
      <defs>
        <filter id="wedge-shadow" x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#000000" floodOpacity="0.28" />
        </filter>
        <filter id="core-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id="core-blend" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <clipPath id="inner-disc-clip">
          <circle cx={cx} cy={cy} r={innerR} />
        </clipPath>
        {slices.map((s) => (
          <radialGradient
            key={`grad-${s.idx}`}
            id={`frosted-slice-${s.idx}`}
            cx={cx}
            cy={cy}
            r={r}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={s.color} stopOpacity="0.95" />
            <stop offset="52%" stopColor={s.color} stopOpacity="0.72" />
            <stop offset="82%" stopColor={s.color} stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
          </radialGradient>
        ))}
      </defs>

      {/* Smoothly blended inner disc with crisp outer edge */}
      <g filter="url(#core-glow)" opacity="0.5">
        {slices.map((s) => (
          <path key={`cg-${s.idx}`} d={s.innerD} fill={s.color} />
        ))}
      </g>
      <g clipPath="url(#inner-disc-clip)">
        <g filter="url(#core-blend)">
          {slices.map((s) => (
            <path key={`ci-${s.idx}`} d={s.d} fill={s.color} />
          ))}
        </g>
      </g>

      {/* Exploded frosted outer wedges floating above the inner disc */}
      {slices.map((s) => (
        <g
          key={s.name}
          transform={`translate(${s.dx}, ${s.dy})`}
          filter="url(#wedge-shadow)"
          onMouseEnter={() => setHoveredIdx(s.idx)}
          onMouseLeave={() => setHoveredIdx(null)}
          className="cursor-pointer transition-transform duration-200"
        >
          <path
            d={s.d}
            fill={`url(#frosted-slice-${s.idx})`}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="0.9"
          />
          {s.showLabel && (
            <text
              x={s.lx}
              y={s.ly}
              textAnchor="middle"
              dominantBaseline="central"
              pointerEvents="none"
              className="fill-[#111827] dark:fill-white text-[13px] font-bold tabular-nums"
            >
              {s.pct}%
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="h-48 flex items-center justify-center rounded-lg border border-dashed border-[#E5E7EB] dark:border-white/[0.08] text-xs text-[#6B7280] dark:text-[#8E929C] text-center px-4">
      {message}
    </div>
  );
}
