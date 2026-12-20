import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CandlestickChart,
  RefreshCw,
  Search,
  Upload,
} from 'lucide-react';
import type { Trade, TradeStatus } from '../types/trade';
import {
  STATUS_OPTIONS,
  formatCurrency,
  formatDate,
  formatPercent,
  formatPrice,
  formatRatio,
  getStatusBadgeClasses,
} from '../lib/format';

interface TradesTableProps {
  trades: Trade[];
  loading: boolean;
  error: string | null;
  onSelectTrade: (trade: Trade) => void;
  onRefresh: () => void;
  onOpenUpload: () => void;
}

function toIsoDay(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

export function TradesTable({
  trades,
  loading,
  error,
  onSelectTrade,
  onRefresh,
  onOpenUpload,
}: TradesTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TradeStatus>('all');

  const filteredTrades = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trades.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!q) return true;
      const inTicker = t.ticker?.toLowerCase().includes(q) ?? false;
      const inTf = t.timeframe?.toLowerCase().includes(q) ?? false;
      const inNotes = t.notes?.toLowerCase().includes(q) ?? false;
      const inTags = (t.tags ?? []).some((tag) => tag.toLowerCase().includes(q));
      return inTicker || inTf || inNotes || inTags;
    });
  }, [trades, search, statusFilter]);

  // Build 28-day Activity Dots Strip from real trade dates (visible_date or created_at)
  const activityDays = useMemo(() => {
    const countsByDay = new Map<string, number>();
    for (const t of trades) {
      const dayKey = toIsoDay(t.visible_date) ?? toIsoDay(t.created_at);
      if (dayKey) {
        countsByDay.set(dayKey, (countsByDay.get(dayKey) ?? 0) + 1);
      }
    }

    const days: { key: string; label: string; count: number }[] = [];
    const today = new Date();
    for (let i = 27; i >= 0; i--) {
      const d = new Date(today);
      d.setUTCDate(today.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      days.push({ key, label, count: countsByDay.get(key) ?? 0 });
    }
    return days;
  }, [trades]);

  const activeDayCount = activityDays.filter((d) => d.count > 0).length;

  return (
    <section id="journal-section" className="space-y-4">
      {/* Activity Dots / Streak Strip */}
      <div className="bento-card rounded-3xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            28-Day Activity
          </span>
          <span className="rounded-full bg-[#C8F135]/15 border border-[#C8F135]/30 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-[#C8F135] tabular-nums">
            {activeDayCount} active {activeDayCount === 1 ? 'day' : 'days'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {activityDays.map((day) => {
            const dotClass =
              day.count >= 3
                ? 'bg-[#C8F135] shadow-[0_0_8px_rgba(200,241,53,0.65)]'
                : day.count === 2
                  ? 'bg-[#C8F135]/75'
                  : day.count === 1
                    ? 'bg-[#C8F135]/45'
                    : 'bg-white/10';
            return (
              <span
                key={day.key}
                title={`${day.label}: ${day.count} ${day.count === 1 ? 'trade' : 'trades'}`}
                className={`h-3 w-3 rounded-full transition-transform hover:scale-125 ${dotClass}`}
              />
            );
          })}
        </div>
      </div>

      {/* Main Trades Bento Table */}
      <div className="bento-card rounded-3xl overflow-hidden">
        {/* Table Header & Filters */}
        <div className="p-5 border-b border-white/5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-slate-100">Execution Log</h2>
            <span className="rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-xs font-mono font-semibold text-slate-300 tabular-nums">
              {filteredTrades.length}
            </span>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              title="Refresh trades"
              className="inline-flex items-center justify-center rounded-full border border-white/10 bg-[#0D0F12] p-1.5 text-slate-400 hover:text-[#C8F135] hover:border-[#C8F135]/40 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Compact Pill Status Filter Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto rounded-full bg-[#0D0F12] p-1 border border-white/5">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition-all ${
                  statusFilter === 'all'
                    ? 'bg-[#C8F135] text-[#0B0D0E]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All
              </button>
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatusFilter(opt.value)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition-all ${
                    statusFilter === opt.value
                      ? 'bg-[#C8F135] text-[#0B0D0E]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Rounded Search Input */}
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ticker, tag, notes..."
                className="w-full sm:w-56 rounded-full border border-white/10 bg-[#0D0F12] pl-9 pr-3.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-[#C8F135]/60 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            Failed to load trades: {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && trades.length === 0 ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-2xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : filteredTrades.length === 0 ? (
          <div className="p-8 sm:p-12">
            <div className="mx-auto max-w-md rounded-3xl border-2 border-dashed border-white/10 bg-[#0D0F12]/60 p-8 text-center">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-[#C8F135]/10 border border-[#C8F135]/30 flex items-center justify-center text-[#C8F135] animate-candle-bob">
                <CandlestickChart className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-bold text-slate-200">
                {trades.length === 0 ? 'No trades logged yet' : 'No matching trades'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {trades.length === 0
                  ? 'Drop a chart screenshot to extract Entry, SL, TP, and R:R automatically.'
                  : 'Try clearing your search or switching the status filter.'}
              </p>
              {trades.length === 0 && (
                <button
                  type="button"
                  onClick={onOpenUpload}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#C8F135] hover:bg-[#d5f754] text-[#0B0D0E] font-bold text-xs px-5 py-2.5 transition-all shadow-[0_0_20px_rgba(200,241,53,0.2)]"
                >
                  <Upload className="h-3.5 w-3.5 stroke-[2.5]" />
                  Upload Screenshot
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 bg-[#0D0F12]/40">
                  <th className="py-3.5 pl-5 pr-3">Ticker</th>
                  <th className="py-3.5 px-3">Side</th>
                  <th className="py-3.5 px-3 text-right">Entry</th>
                  <th className="py-3.5 px-3 text-right">Stop Loss</th>
                  <th className="py-3.5 px-3 text-right">Take Profit</th>
                  <th className="py-3.5 px-3 text-right">R:R</th>
                  <th className="py-3.5 px-3 text-right">Move %</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3 text-right">PnL</th>
                  <th className="py-3.5 px-3">Tags</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] text-sm">
                {filteredTrades.map((trade) => {
                  const isLong = trade.direction?.toLowerCase() === 'long';
                  const isShort = trade.direction?.toLowerCase() === 'short';
                  const pnlColor =
                    trade.pnl === null || trade.pnl === 0
                      ? 'text-slate-300'
                      : trade.pnl > 0
                        ? 'text-[#C8F135]'
                        : 'text-rose-400';

                  return (
                    <tr
                      key={trade.id}
                      onClick={() => onSelectTrade(trade)}
                      className="group cursor-pointer hover:bg-white/[0.03] transition-all"
                    >
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-100 group-hover:text-[#C8F135] transition-colors">
                            {trade.ticker || 'UNKNOWN'}
                          </span>
                          {trade.timeframe && (
                            <span className="rounded-lg bg-white/5 border border-white/10 px-1.5 py-0.5 text-[11px] font-mono text-slate-300">
                              {trade.timeframe}
                            </span>
                          )}
                          {trade.needs_review && (
                            <span
                              title="Needs review"
                              className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold text-amber-300"
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                              Review
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {trade.direction ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                              isLong
                                ? 'bg-[#C8F135]/15 text-[#C8F135] border border-[#C8F135]/30'
                                : isShort
                                  ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                  : 'bg-white/5 text-slate-300 border border-white/10'
                            }`}
                          >
                            {isLong && <ArrowUpRight className="h-3 w-3 stroke-[2.5]" />}
                            {isShort && <ArrowDownRight className="h-3 w-3 stroke-[2.5]" />}
                            {trade.direction}
                          </span>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-200 tabular-nums whitespace-nowrap">
                        {formatPrice(trade.entry)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-rose-300/90 tabular-nums whitespace-nowrap">
                        {formatPrice(trade.stop_loss)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-emerald-300/90 tabular-nums whitespace-nowrap">
                        {formatPrice(trade.take_profit)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-200 tabular-nums whitespace-nowrap">
                        {formatRatio(trade.risk_reward)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                        {formatPercent(trade.move_pct)}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getStatusBadgeClasses(
                            trade.status
                          )}`}
                        >
                          {trade.status || 'unset'}
                        </span>
                      </td>

                      <td
                        className={`py-3.5 px-3 text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap ${pnlColor}`}
                      >
                        {formatCurrency(trade.pnl)}
                      </td>

                      <td className="py-3.5 px-3 max-w-[180px]">
                        {trade.tags && trade.tags.length > 0 ? (
                          <div className="flex items-center gap-1 flex-wrap">
                            {trade.tags.slice(0, 2).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-white/5 border border-white/10 px-2 py-0.5 text-[11px] text-slate-300"
                              >
                                {tag}
                              </span>
                            ))}
                            {trade.tags.length > 2 && (
                              <span className="text-[11px] font-mono text-slate-500">
                                +{trade.tags.length - 2}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-600 text-xs">—</span>
                        )}
                      </td>

                      <td className="py-3.5 pl-3 pr-5 text-right font-mono text-xs text-slate-400 whitespace-nowrap">
                        {trade.visible_date || formatDate(trade.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
