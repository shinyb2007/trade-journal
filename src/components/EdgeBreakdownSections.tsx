import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { FeeMode } from '../lib/storage';
import { formatRMultiple, getEffectivePnl, getTradeDayKey, getTradeRValue } from '../lib/analytics';
import { formatCurrency } from '../lib/format';
import type { Trade } from '../types/trade';
import { InfoHint } from './InfoHint';

interface EdgeBreakdownSectionsProps {
  trades: Trade[];
  feeMode: FeeMode;
  blurBalance: boolean;
}

type UnitMode = 'usd' | 'r';
type DirectionFilter = 'all' | 'long' | 'short';

const CARD_SURFACE =
  'bg-white dark:bg-[#121418] border border-[#E5E7EB] dark:border-white/[0.07] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.04)]';

const INNER_TILE =
  'bg-[#F9FAFB] dark:bg-white/[0.025] border border-[#E5E7EB] dark:border-white/[0.06] rounded-lg';

const SESSIONS = ['Asian', 'London', 'NY AM', 'NY PM'] as const;
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;
const HOUR_BUCKETS = [0, 3, 6, 9, 12, 15, 18, 21] as const;

function normalizeSession(raw: string | null | undefined, createdAt: string): string {
  const s = (raw ?? '').trim().toLowerCase();
  if (s.includes('asia') || s.includes('tokyo') || s.includes('sydney')) return 'Asian';
  if (s.includes('london') || s.includes('eu')) return 'London';
  if (s.includes('ny am') || s.includes('morning') || s === 'ny') return 'NY AM';
  if (s.includes('ny pm') || s.includes('afternoon')) return 'NY PM';

  const h = new Date(createdAt).getHours();
  if (Number.isNaN(h)) return 'NY AM';
  if (h >= 0 && h < 8) return 'Asian';
  if (h >= 8 && h < 13) return 'London';
  if (h >= 13 && h < 17) return 'NY AM';
  return 'NY PM';
}

export function EdgeBreakdownSections({
  trades,
  feeMode,
  blurBalance,
}: EdgeBreakdownSectionsProps) {
  const [unit, setUnit] = useState<UnitMode>('usd');
  const [dirFilter, setDirFilter] = useState<DirectionFilter>('all');

  const getMetric = (t: Trade): number | null => {
    if (unit === 'r') return getTradeRValue(t);
    return getEffectivePnl(t, feeMode);
  };

  const formatMetric = (val: number | null): string => {
    if (val === null || !Number.isFinite(val)) return '—';
    if (unit === 'r') return formatRMultiple(val);
    if (blurBalance) return '••••';
    return formatCurrency(val);
  };

  // 1. Metric Strip + 2. Underwater Drawdown
  const { expectancy, avgWin, avgLoss, maxDdVal, maxDdPct, drawdownSeries } = useMemo(() => {
    const closed = trades.filter(
      (t) => t.status === 'win' || t.status === 'loss' || t.status === 'breakeven'
    );
    const winVals: number[] = [];
    const lossVals: number[] = [];
    let total = 0;
    let count = 0;

    let equity = 0;
    let peak = 0;
    let maxDd = 0;
    let maxPct = 0;

    const ddPoints: Array<{ label: string; drawdown: number }> = [];

    for (let i = 0; i < closed.length; i++) {
      const t = closed[i];
      const v = getMetric(t);
      if (v === null) continue;
      total += v;
      count += 1;
      if (v > 0) winVals.push(v);
      else if (v < 0) lossVals.push(Math.abs(v));

      equity += v;
      if (equity > peak) peak = equity;
      const dd = equity - peak; // <= 0
      if (Math.abs(dd) > maxDd) {
        maxDd = Math.abs(dd);
        maxPct = peak > 0 ? (maxDd / peak) * 100 : 0;
      }
      const day = getTradeDayKey(t);
      ddPoints.push({
        label: day ?? `#${i + 1}`,
        drawdown: Number(dd.toFixed(2)),
      });
    }

    if (ddPoints.length === 1) {
      ddPoints.unshift({ label: 'Start', drawdown: 0 });
    }

    return {
      expectancy: count > 0 ? total / count : null,
      avgWin: winVals.length > 0 ? winVals.reduce((a, b) => a + b, 0) / winVals.length : null,
      avgLoss: lossVals.length > 0 ? lossVals.reduce((a, b) => a + b, 0) / lossVals.length : null,
      maxDdVal: count > 0 ? maxDd : null,
      maxDdPct: count > 0 ? maxPct : 0,
      drawdownSeries: ddPoints,
    };
  }, [trades, unit, feeMode]);

  // 3A. Setup / Playbook Breakdown
  const setupRows = useMemo(() => {
    const map = new Map<string, { net: number; wins: number; decided: number; count: number }>();
    for (const t of trades) {
      const key = t.setup_tag?.trim() || 'Untagged';
      const prev = map.get(key) ?? { net: 0, wins: 0, decided: 0, count: 0 };
      prev.count += 1;
      if (t.status === 'win') {
        prev.wins += 1;
        prev.decided += 1;
      } else if (t.status === 'loss') {
        prev.decided += 1;
      }
      const v = getMetric(t);
      if (v !== null) prev.net += v;
      map.set(key, prev);
    }

    const rows = Array.from(map.entries())
      .map(([name, s]) => ({
        name,
        net: Number(s.net.toFixed(2)),
        winRate: s.decided > 0 ? (s.wins / s.decided) * 100 : 0,
        count: s.count,
      }))
      .sort((a, b) => b.net - a.net);

    const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(r.net)));
    return rows.map((r) => ({ ...r, pctWidth: (Math.abs(r.net) / maxAbs) * 100 }));
  }, [trades, unit, feeMode]);

  // 3B. Instrument & Direction Split
  const instrumentData = useMemo(() => {
    const map = new Map<string, { net: number; count: number }>();
    for (const t of trades) {
      if (dirFilter !== 'all' && t.direction?.toLowerCase() !== dirFilter) continue;
      const sym = t.ticker?.trim() || 'Untagged';
      const v = getMetric(t);
      if (v === null) continue;
      const prev = map.get(sym) ?? { net: 0, count: 0 };
      prev.net += v;
      prev.count += 1;
      map.set(sym, prev);
    }
    return Array.from(map.entries())
      .map(([symbol, s]) => ({
        symbol,
        net: Number(s.net.toFixed(2)),
        count: s.count,
      }))
      .sort((a, b) => b.net - a.net)
      .slice(0, 8);
  }, [trades, dirFilter, unit, feeMode]);

  // 4A. Session Performance
  const sessionData = useMemo(() => {
    const map = new Map<string, { net: number; wins: number; decided: number }>();
    for (const s of SESSIONS) map.set(s, { net: 0, wins: 0, decided: 0 });
    for (const t of trades) {
      const sess = normalizeSession(t.session, t.created_at);
      const prev = map.get(sess) ?? { net: 0, wins: 0, decided: 0 };
      if (t.status === 'win') {
        prev.wins += 1;
        prev.decided += 1;
      } else if (t.status === 'loss') {
        prev.decided += 1;
      }
      const v = getMetric(t);
      if (v !== null) prev.net += v;
      map.set(sess, prev);
    }
    return SESSIONS.map((sess) => {
      const s = map.get(sess)!;
      const wr = s.decided > 0 ? Math.round((s.wins / s.decided) * 100) : 0;
      return {
        session: sess,
        net: Number(s.net.toFixed(2)),
        winRateLabel: s.decided > 0 ? `${wr}%` : '—',
      };
    });
  }, [trades, unit, feeMode]);

  // 4B. Day x Hour Heatmap
  const heatmapGrid = useMemo(() => {
    const cellMap = new Map<
      string,
      { net: number; count: number; lossTotal: number; lossCount: number }
    >();
    for (const t of trades) {
      const dt = new Date(t.created_at);
      if (Number.isNaN(dt.getTime())) continue;
      const jsDay = dt.getDay(); // 0=Sun, 1=Mon..5=Fri
      if (jsDay === 0 || jsDay === 6) continue;
      const dayLabel = DAYS[jsDay - 1];
      const bucket = Math.floor(dt.getHours() / 3) * 3;
      const key = `${dayLabel}-${bucket}`;
      const rawV = getMetric(t) ?? 0;
      const v = t.status === 'loss' && rawV > 0 ? -Math.abs(rawV) : rawV;
      const prev = cellMap.get(key) ?? { net: 0, count: 0, lossTotal: 0, lossCount: 0 };
      prev.net += v;
      prev.count += 1;
      if (t.status === 'loss' || v < 0) {
        prev.lossCount += 1;
        prev.lossTotal += -Math.abs(v);
      }
      cellMap.set(key, prev);
    }
    const maxAbs = Math.max(
      1,
      ...Array.from(cellMap.values()).map((c) => Math.abs(c.net))
    );
    const worstSlots = Array.from(cellMap.entries())
      .filter(([, c]) => c.lossCount > 0)
      .map(([key, c]) => {
        const [day, hourStr] = key.split('-');
        return {
          key,
          day,
          hour: `${hourStr.padStart(2, '0')}:00`,
          net: c.lossTotal < 0 ? c.lossTotal : c.net,
          count: c.lossCount,
        };
      })
      .sort((a, b) => a.net - b.net)
      .slice(0, 6);
    return { cellMap, maxAbs, worstSlots };
  }, [trades, unit, feeMode]);

  // 5A. R-Multiple Distribution
  const rBins = useMemo(() => {
    const bins = [
      { label: '<-2R', count: 0, tone: 'red' },
      { label: '-1R', count: 0, tone: 'red' },
      { label: 'BE', count: 0, tone: 'neutral' },
      { label: '+1R', count: 0, tone: 'green' },
      { label: '+2R', count: 0, tone: 'green' },
      { label: '+3R+', count: 0, tone: 'green' },
    ];
    for (const t of trades) {
      const r = getTradeRValue(t);
      if (r === null) continue;
      if (t.status === 'breakeven' || Math.abs(r) < 0.25) bins[2].count += 1;
      else if (r <= -1.5) bins[0].count += 1;
      else if (r < 0) bins[1].count += 1;
      else if (r < 1.5) bins[3].count += 1;
      else if (r < 2.5) bins[4].count += 1;
      else bins[5].count += 1;
    }
    return bins;
  }, [trades]);

  // 5B. Plan Adherence (Followed Rules vs Broke Rules)
  const adherence = useMemo(() => {
    const followed = { net: 0, wins: 0, decided: 0, count: 0 };
    const broke = { net: 0, wins: 0, decided: 0, count: 0 };
    for (const t of trades) {
      const isBroke =
        Boolean(t.is_rule_bypass) ||
        (Array.isArray(t.mistake_tags) && t.mistake_tags.length > 0);
      const target = isBroke ? broke : followed;
      target.count += 1;
      if (t.status === 'win') {
        target.wins += 1;
        target.decided += 1;
      } else if (t.status === 'loss') {
        target.decided += 1;
      }
      const v = getMetric(t);
      if (v !== null) target.net += v;
    }
    const maxAbs = Math.max(1, Math.abs(followed.net), Math.abs(broke.net));
    return {
      followed: {
        ...followed,
        winRate: followed.decided > 0 ? (followed.wins / followed.decided) * 100 : 0,
        barPct: (Math.abs(followed.net) / maxAbs) * 100,
      },
      broke: {
        ...broke,
        winRate: broke.decided > 0 ? (broke.wins / broke.decided) * 100 : 0,
        barPct: (Math.abs(broke.net) / maxAbs) * 100,
      },
    };
  }, [trades, unit, feeMode]);

  const winSplitPct =
    avgWin !== null && avgLoss !== null && avgWin + avgLoss > 0
      ? (avgWin / (avgWin + avgLoss)) * 100
      : 50;

  return (
    <div className="space-y-4 pt-2">
      {/* 1. Section Sub-Header + $ | R Toggle */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold tracking-tight text-[#111827] dark:text-[#F4F4F5]">
          Where Your Edge Comes From
        </h2>
        <div className="inline-flex rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-white dark:bg-[#121418] p-0.5 text-xs">
          {(['usd', 'r'] as UnitMode[]).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setUnit(u)}
              className={`rounded-md px-2.5 py-1 font-medium uppercase transition-colors ${
                unit === u
                  ? 'bg-[#111827] text-white dark:bg-white/[0.1] dark:text-white'
                  : 'text-[#6B7280] dark:text-[#8E929C]'
              }`}
            >
              {u === 'usd' ? '$' : 'R'}
            </button>
          ))}
        </div>
      </div>

      {/* Metric Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`${CARD_SURFACE} p-4 sm:p-5`}>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#8E929C]">
            <span>Avg Profit per Trade</span>
            <InfoHint
              shows="How much you make or lose on an average trade."
              doesnt="Guarantee every single trade will hit this number."
            />
          </div>
          <div
            className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${
              expectancy !== null && expectancy > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : expectancy !== null && expectancy < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-[#111827] dark:text-[#F4F4F5]'
            }`}
          >
            {formatMetric(expectancy)}
          </div>
          <div className="mt-1 text-xs text-[#6B7280] dark:text-[#8E929C]">
            avg per closed trade
          </div>
        </div>

        <div className={`${CARD_SURFACE} p-4 sm:p-5`}>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#8E929C]">
            <span>Average Win vs. Average Loss</span>
            <InfoHint
              shows="Compares your typical winning trade to your typical losing trade."
              doesnt="Show how often you win or lose."
            />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2 text-lg font-semibold tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400">
              {formatMetric(avgWin)}
            </span>
            <span className="text-rose-600 dark:text-rose-400">
              {avgLoss !== null ? `-${formatMetric(avgLoss).replace(/^[+-]/, '')}` : '—'}
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full overflow-hidden flex bg-[#F3F4F6] dark:bg-white/[0.06]">
            <div
              className="h-full bg-emerald-500"
              style={{ width: `${winSplitPct}%` }}
            />
            <div
              className="h-full bg-rose-500"
              style={{ width: `${100 - winSplitPct}%` }}
            />
          </div>
        </div>

        <div className={`${CARD_SURFACE} p-4 sm:p-5`}>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#8E929C]">
            <span>Biggest Drop from Peak</span>
            <InfoHint
              shows="The worst drop your account had from its highest point."
              doesnt="Mean your account stayed down—you may have recovered."
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-2xl font-semibold tracking-tight tabular-nums text-rose-600 dark:text-rose-400">
              {maxDdVal !== null ? `-${formatMetric(maxDdVal).replace(/^[+-]/, '')}` : '—'}
            </span>
            <span className="text-xs text-[#6B7280] dark:text-[#8E929C] tabular-nums">
              {maxDdPct > 0 ? `(${maxDdPct.toFixed(1)}%)` : '0.0%'}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#6B7280] dark:text-[#8E929C]">
            peak-to-trough depth
          </div>
        </div>
      </div>

      {/* 2. Underwater Drawdown Chart */}
      <div className={`${CARD_SURFACE} p-5`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F4F4F5]">
              Account Dips Over Time
            </h3>
            <InfoHint
              shows="How deep your account dipped below its best point over time."
              doesnt="Show total profit—only the dips along the way."
            />
          </div>
          <span className="text-xs text-[#6B7280] dark:text-[#8E929C] tabular-nums">
            Peak-to-trough ({unit === 'usd' ? '$' : 'R'})
          </span>
        </div>
        {drawdownSeries.length === 0 ? (
          <EmptyCard text="Log closed trades to view drawdown depth." />
        ) : (
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={drawdownSeries}>
                <defs>
                  <linearGradient id="ddFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EF4444" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#EF4444" stopOpacity={0.02} />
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
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#181A20',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#F4F4F5',
                  }}
                  formatter={(v: unknown) => [formatMetric(Number(v)), 'Drawdown']}
                />
                <Area
                  type="monotone"
                  dataKey="drawdown"
                  stroke="#EF4444"
                  strokeWidth={1.75}
                  fill="url(#ddFill)"
                  isAnimationActive={true}
                  animationDuration={700}
                  animationEasing="ease-out"
                  dot={(props: { cx?: number; cy?: number; index?: number }) => {
                    if (
                      props.cx == null ||
                      props.cy == null ||
                      props.index !== drawdownSeries.length - 1
                    ) {
                      return <g key={`dd-empty-${props.index}`} />;
                    }
                    return (
                      <g key="live-dd-dot">
                        <circle cx={props.cx} cy={props.cy} r={4} fill="#EF4444" opacity={0.35}>
                          <animate
                            attributeName="r"
                            values="4;11;4"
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
                        <circle cx={props.cx} cy={props.cy} r={3.5} fill="#EF4444" stroke="#FFFFFF" strokeWidth={1.5} />
                      </g>
                    );
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 3. Where Your Edge Lives */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Playbook / Setup Breakdown */}
        <div className={`${CARD_SURFACE} p-5`}>
          <div className="flex items-center gap-1.5 mb-4">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F4F4F5]">
              Best &amp; Worst Strategies
            </h3>
            <InfoHint
              shows="Which trade setups make or lose you money."
              doesnt="Account for changing market conditions."
            />
          </div>
          {setupRows.length === 0 ? (
            <EmptyCard text="No setup data yet." />
          ) : (
            <div className="space-y-3">
              {setupRows.map((row) => (
                <div key={row.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#111827] dark:text-[#F4F4F5] truncate">
                      {row.name}{' '}
                      <span className="text-[#6B7280] dark:text-[#8E929C] font-normal tabular-nums">
                        (n={row.count})
                      </span>
                    </span>
                    <span className="flex items-center gap-3 tabular-nums shrink-0">
                      <span className="text-[#6B7280] dark:text-[#8E929C]">
                        {row.winRate.toFixed(0)}% WR
                      </span>
                      <span
                        className={`font-semibold ${
                          row.net >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatMetric(row.net)}
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F3F4F6] dark:bg-white/[0.04] grid grid-cols-2 overflow-hidden">
                    <div className="flex justify-end pr-0.5">
                      {row.net < 0 && (
                        <div
                          className="h-full rounded-l-full bg-rose-500/80"
                          style={{ width: `${row.pctWidth}%` }}
                        />
                      )}
                    </div>
                    <div className="flex justify-start pl-0.5">
                      {row.net >= 0 && (
                        <div
                          className="h-full rounded-r-full bg-emerald-500/85"
                          style={{ width: `${row.pctWidth}%` }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Instrument & Direction Split */}
        <div className={`${CARD_SURFACE} p-5`}>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F4F4F5]">
                Profit by Coin / Stock
              </h3>
              <InfoHint
                shows="Which symbols and directions (Long/Short) perform best."
                doesnt="Predict which symbol will move next."
              />
            </div>
            <div className="inline-flex rounded-lg border border-[#E5E7EB] dark:border-white/[0.08] bg-[#F9FAFB] dark:bg-white/[0.03] p-0.5 text-xs">
              {(['all', 'long', 'short'] as DirectionFilter[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDirFilter(d)}
                  className={`rounded-md px-2.5 py-1 capitalize font-medium transition-colors ${
                    dirFilter === d
                      ? 'bg-white dark:bg-white/[0.1] text-[#111827] dark:text-white shadow-sm'
                      : 'text-[#6B7280] dark:text-[#8E929C]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {instrumentData.length === 0 ? (
            <EmptyCard text="No closed trades match this direction." />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={instrumentData} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <CartesianGrid
                    horizontal={false}
                    stroke="currentColor"
                    className="text-[#E5E7EB] dark:text-white/[0.06]"
                  />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717A' }} />
                  <YAxis
                    type="category"
                    dataKey="symbol"
                    width={90}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#9CA3AF' }}
                  />
                  <ReferenceLine x={0} stroke="#3F3F46" />
                  <Tooltip
                    cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                    contentStyle={{
                      backgroundColor: '#181A20',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 10,
                      fontSize: 12,
                      color: '#F4F4F5',
                    }}
                    formatter={(v: unknown) => [formatMetric(Number(v)), 'Net']}
                  />
                  <Bar
                    dataKey="net"
                    radius={[0, 4, 4, 0]}
                    isAnimationActive={true}
                    animationDuration={600}
                    animationEasing="ease-out"
                  >
                    {instrumentData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.net >= 0 ? '#10B981' : '#EF4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* 4. When Your Edge Works */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Session Performance */}
        <div className={`${CARD_SURFACE} p-5 lg:col-span-5`}>
          <div className="flex items-center gap-1.5 mb-4">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F4F4F5]">
              Best Time of Day
            </h3>
            <InfoHint
              shows="Which market session (Asian, London, NY) works best for you."
              doesnt="Factor in one-off news events."
            />
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sessionData} margin={{ top: 18 }}>
                <CartesianGrid
                  vertical={false}
                  stroke="currentColor"
                  className="text-[#E5E7EB] dark:text-white/[0.06]"
                />
                <XAxis dataKey="session" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717A' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717A' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#181A20',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#F4F4F5',
                  }}
                  formatter={(v: unknown) => [formatMetric(Number(v)), 'Net']}
                />
                <Bar dataKey="net" radius={[4, 4, 0, 0]}>
                  <LabelList
                    dataKey="winRateLabel"
                    position="top"
                    style={{ fontSize: 10, fill: '#9CA3AF' }}
                  />
                  {sessionData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.net >= 0 ? '#10B981' : '#EF4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Day x Hour Heatmap */}
        <div className={`${CARD_SURFACE} p-5 lg:col-span-7 overflow-x-auto`}>
          <div className="flex items-center gap-1.5 mb-4">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F4F4F5]">
              Best Days &amp; Hours
            </h3>
            <InfoHint
              shows="Which weekdays and hours you trade best."
              doesnt="Mean you should force trades just because a box is green."
            />
          </div>
          <div className="min-w-[420px] space-y-1.5">
            <div className="grid grid-cols-9 gap-1.5 text-[10px] text-[#6B7280] dark:text-[#8E929C] text-center">
              <div />
              {HOUR_BUCKETS.map((h) => (
                <div key={h} className="tabular-nums">
                  {String(h).padStart(2, '0')}:00
                </div>
              ))}
            </div>
            {DAYS.map((day) => (
              <div key={day} className="grid grid-cols-9 gap-1.5 items-center">
                <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#8E929C]">
                  {day}
                </span>
                {HOUR_BUCKETS.map((h) => {
                  const cell = heatmapGrid.cellMap.get(`${day}-${h}`);
                  const count = cell?.count ?? 0;
                  const net = cell?.net ?? 0;
                  const intensity =
                    count > 0 ? Math.min(0.85, 0.25 + (Math.abs(net) / heatmapGrid.maxAbs) * 0.6) : 0;
                  const bgStyle =
                    count === 0
                      ? undefined
                      : net > 0
                        ? { backgroundColor: `rgba(16, 185, 129, ${intensity})` }
                        : net < 0
                          ? { backgroundColor: `rgba(239, 68, 68, ${intensity})` }
                          : undefined;

                  return (
                    <div
                      key={h}
                      title={
                        count > 0
                          ? `${day} ${String(h).padStart(2, '0')}:00 — ${formatMetric(net)} (${count} trade${count === 1 ? '' : 's'})`
                          : `${day} ${String(h).padStart(2, '0')}:00 — No trades`
                      }
                      style={bgStyle}
                      className="h-8 rounded-md border border-[#E5E7EB] dark:border-white/[0.06] bg-[#F9FAFB] dark:bg-white/[0.03] flex items-center justify-center text-[10px] font-medium tabular-nums text-[#111827] dark:text-white/85"
                    >
                      {count > 0 ? count : ''}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4B. Separate Worst / Red Days & Hours Card */}
      <div className={`${CARD_SURFACE} p-5`}>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F4F4F5]">
              Worst Days &amp; Hours
            </h3>
            <InfoHint
              shows="The weekdays and 3-hour windows where you lost the most money."
              doesnt="Mean you can never trade then—just be extra selective."
            />
          </div>
          <span className="text-xs text-[#6B7280] dark:text-[#8E929C] tabular-nums">
            {heatmapGrid.worstSlots.length} red {heatmapGrid.worstSlots.length === 1 ? 'window' : 'windows'}
          </span>
        </div>

        {heatmapGrid.worstSlots.length === 0 ? (
          <EmptyCard text="No losing day/hour windows yet." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {heatmapGrid.worstSlots.map((slot) => (
              <div
                key={slot.key}
                className="rounded-lg border border-rose-500/25 bg-rose-500/[0.05] px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-semibold text-[#111827] dark:text-[#F4F4F5]">
                    {slot.day} · {slot.hour}
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#8E929C] tabular-nums">
                    {slot.count} {slot.count === 1 ? 'loss' : 'losses'}
                  </div>
                </div>
                <div className="text-sm font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                  {formatMetric(slot.net)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. Execution & Discipline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* R-Multiple Distribution */}
        <div className={`${CARD_SURFACE} p-5`}>
          <div className="flex items-center gap-1.5 mb-4">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F4F4F5]">
              Win &amp; Loss Size Spread
            </h3>
            <InfoHint
              shows="Groups your trades by how big the win or loss was compared to your risk."
              doesnt="Show exact dollar amounts."
            />
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rBins}>
                <CartesianGrid
                  vertical={false}
                  stroke="currentColor"
                  className="text-[#E5E7EB] dark:text-white/[0.06]"
                />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717A' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717A' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#181A20',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#F4F4F5',
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {rBins.map((b, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        b.tone === 'green'
                          ? '#10B981'
                          : b.tone === 'red'
                            ? '#EF4444'
                            : '#6B7280'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Plan Adherence */}
        <div className={`${CARD_SURFACE} p-5 flex flex-col justify-between`}>
          <div className="flex items-center gap-1.5 mb-4">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F4F4F5]">
              Following Your Plan
            </h3>
            <InfoHint
              shows="Compares your results when you followed your rules vs. broke them."
              doesnt="Judge individual trades—only your overall discipline."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-auto">
            <div className={`${INNER_TILE} p-4 space-y-2`}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  Followed Rules
                </span>
                <span className="text-[#6B7280] dark:text-[#8E929C] tabular-nums">
                  {adherence.followed.count} trades
                </span>
              </div>
              <div className="text-xl font-semibold tabular-nums text-[#111827] dark:text-[#F4F4F5]">
                {formatMetric(adherence.followed.net)}
              </div>
              <div className="text-xs text-[#6B7280] dark:text-[#8E929C] tabular-nums">
                Win Rate: {adherence.followed.winRate.toFixed(0)}%
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#E5E7EB] dark:bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${adherence.followed.barPct}%` }}
                />
              </div>
            </div>

            <div className={`${INNER_TILE} p-4 space-y-2`}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-rose-600 dark:text-rose-400">
                  Broke Rules
                </span>
                <span className="text-[#6B7280] dark:text-[#8E929C] tabular-nums">
                  {adherence.broke.count} trades
                </span>
              </div>
              <div className="text-xl font-semibold tabular-nums text-[#111827] dark:text-[#F4F4F5]">
                {formatMetric(adherence.broke.net)}
              </div>
              <div className="text-xs text-[#6B7280] dark:text-[#8E929C] tabular-nums">
                Win Rate: {adherence.broke.winRate.toFixed(0)}%
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#E5E7EB] dark:bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full"
                  style={{ width: `${adherence.broke.barPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyCard({ text }: { text: string }) {
  return (
    <div className="h-40 flex items-center justify-center rounded-lg border border-dashed border-[#E5E7EB] dark:border-white/[0.08] text-xs text-[#6B7280] dark:text-[#8E929C] text-center px-4">
      {text}
    </div>
  );
}
