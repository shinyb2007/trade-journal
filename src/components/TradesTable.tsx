import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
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

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 overflow-hidden">
      {/* Table Header & Filters */}
      <div className="p-4 sm:p-5 border-b border-slate-800/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-base font-semibold text-slate-100">Trades</h2>
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300 tabular-nums">
            {filteredTrades.length}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh trades"
            className="ml-1 inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-950 p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Status filter pills */}
          <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === 'all'
                  ? 'bg-slate-800 text-slate-100'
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
                className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  statusFilter === opt.value
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter ticker, tag, notes..."
              className="w-full sm:w-56 rounded-xl border border-slate-800 bg-slate-950 pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="m-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          Failed to load trades: {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && trades.length === 0 ? (
        <div className="p-6 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-12 rounded-xl bg-slate-800/40 animate-pulse" />
          ))}
        </div>
      ) : filteredTrades.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-300">
            {trades.length === 0 ? 'No trades logged yet' : 'No matching trades'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {trades.length === 0
              ? 'Upload a chart screenshot to extract levels and log your first trade.'
              : 'Try clearing your search or status filter.'}
          </p>
          {trades.length === 0 && (
            <button
              type="button"
              onClick={onOpenUpload}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs px-4 py-2 transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Screenshot
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/80 text-[11px] font-medium uppercase tracking-wider text-slate-400 bg-slate-950/40">
                <th className="py-3 pl-5 pr-3">Ticker</th>
                <th className="py-3 px-3">Side</th>
                <th className="py-3 px-3 text-right">Entry</th>
                <th className="py-3 px-3 text-right">Stop Loss</th>
                <th className="py-3 px-3 text-right">Take Profit</th>
                <th className="py-3 px-3 text-right">R:R</th>
                <th className="py-3 px-3 text-right">Move %</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">PnL</th>
                <th className="py-3 px-3">Tags</th>
                <th className="py-3 pl-3 pr-5 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {filteredTrades.map((trade) => {
                const isLong = trade.direction?.toLowerCase() === 'long';
                const isShort = trade.direction?.toLowerCase() === 'short';
                const pnlColor =
                  trade.pnl === null || trade.pnl === 0
                    ? 'text-slate-300'
                    : trade.pnl > 0
                      ? 'text-emerald-400'
                      : 'text-rose-400';

                return (
                  <tr
                    key={trade.id}
                    onClick={() => onSelectTrade(trade)}
                    className="group cursor-pointer hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors">
                          {trade.ticker || 'UNKNOWN'}
                        </span>
                        {trade.timeframe && (
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-mono text-slate-300">
                            {trade.timeframe}
                          </span>
                        )}
                        {trade.needs_review && (
                          <span
                            title="Needs review"
                            className="inline-flex items-center text-amber-400"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {trade.direction ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium capitalize ${
                            isLong
                              ? 'bg-emerald-500/10 text-emerald-300'
                              : isShort
                                ? 'bg-rose-500/10 text-rose-300'
                                : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {isLong && <ArrowUpRight className="h-3 w-3" />}
                          {isShort && <ArrowDownRight className="h-3 w-3" />}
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
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getStatusBadgeClasses(
                          trade.status
                        )}`}
                      >
                        {trade.status || 'unset'}
                      </span>
                    </td>

                    <td
                      className={`py-3.5 px-3 text-right font-mono text-xs font-medium tabular-nums whitespace-nowrap ${pnlColor}`}
                    >
                      {formatCurrency(trade.pnl)}
                    </td>

                    <td className="py-3.5 px-3 max-w-[180px]">
                      {trade.tags && trade.tags.length > 0 ? (
                        <div className="flex items-center gap-1 flex-wrap">
                          {trade.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-slate-800/90 border border-slate-700/70 px-1.5 py-0.5 text-[11px] text-slate-300"
                            >
                              {tag}
                            </span>
                          ))}
                          {trade.tags.length > 2 && (
                            <span className="text-[11px] text-slate-500">
                              +{trade.tags.length - 2}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-600 text-xs">—</span>
                      )}
                    </td>

                    <td className="py-3.5 pl-3 pr-5 text-right text-xs text-slate-400 whitespace-nowrap">
                      {trade.visible_date || formatDate(trade.created_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
