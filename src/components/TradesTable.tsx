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
    <section id="journal-section" className="bg-white border border-[#E0E3EB] rounded-lg overflow-hidden">
      {/* Filter & Search Bar */}
      <div className="px-4 py-3 border-b border-[#E0E3EB] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-[#131722]">Trades</h2>
          <span className="rounded bg-[#F0F3FA] border border-[#E0E3EB] px-2 py-0.5 text-xs font-medium text-[#787B86] tabular-nums">
            {filteredTrades.length}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh trades"
            className="inline-flex items-center justify-center rounded-md border border-[#E0E3EB] bg-white p-1.5 text-[#787B86] hover:text-[#131722] hover:bg-[#F8F9FD] disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Flat Pill Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === 'all'
                  ? 'bg-[#E3ECFF] text-[#2962FF]'
                  : 'text-[#787B86] hover:text-[#131722] hover:bg-[#F8F9FD]'
              }`}
            >
              All
            </button>
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  statusFilter === opt.value
                    ? 'bg-[#E3ECFF] text-[#2962FF]'
                    : 'text-[#787B86] hover:text-[#131722] hover:bg-[#F8F9FD]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#787B86] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticker, tag, notes..."
              className="w-full sm:w-56 rounded-md border border-[#E0E3EB] bg-white pl-8 pr-3 py-1.5 text-xs text-[#131722] placeholder:text-[#787B86]/70 focus:border-[#2962FF] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="m-4 rounded-md border border-[#F23645]/30 bg-[#FDECEF] px-3.5 py-2.5 text-xs text-[#F23645]">
          Failed to load trades: {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && trades.length === 0 ? (
        <div className="p-4 space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 rounded bg-[#F0F3FA] animate-pulse" />
          ))}
        </div>
      ) : filteredTrades.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[#131722]">
            {trades.length === 0 ? 'No trades logged yet' : 'No matching trades'}
          </p>
          <p className="mt-1 text-xs text-[#787B86]">
            {trades.length === 0
              ? 'Upload a chart screenshot to extract levels and log your first trade.'
              : 'Try clearing your search or switching the status filter.'}
          </p>
          {trades.length === 0 && (
            <button
              type="button"
              onClick={onOpenUpload}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#2962FF] hover:bg-[#1E53E5] text-white font-medium text-xs px-3.5 py-2 transition-colors"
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
              <tr className="border-b border-[#E0E3EB] bg-[#F8F9FD] text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
                <th className="py-2.5 pl-4 pr-3">Symbol</th>
                <th className="py-2.5 px-3">Side</th>
                <th className="py-2.5 px-3 text-right">Entry</th>
                <th className="py-2.5 px-3 text-right">Stop Loss</th>
                <th className="py-2.5 px-3 text-right">Take Profit</th>
                <th className="py-2.5 px-3 text-right">R:R</th>
                <th className="py-2.5 px-3 text-right">Move %</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">PnL</th>
                <th className="py-2.5 px-3">Tags</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E3EB] text-xs">
              {filteredTrades.map((trade) => {
                const isLong = trade.direction?.toLowerCase() === 'long';
                const isShort = trade.direction?.toLowerCase() === 'short';
                const pnlColor =
                  trade.pnl === null || trade.pnl === 0
                    ? 'text-[#131722]'
                    : trade.pnl > 0
                      ? 'text-[#089981]'
                      : 'text-[#F23645]';

                return (
                  <tr
                    key={trade.id}
                    onClick={() => onSelectTrade(trade)}
                    className="group cursor-pointer hover:bg-[#F8F9FD] transition-colors"
                  >
                    <td className="py-2.5 pl-4 pr-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#131722] group-hover:text-[#2962FF] transition-colors">
                          {trade.ticker || 'UNKNOWN'}
                        </span>
                        {trade.timeframe && (
                          <span className="rounded bg-[#F0F3FA] border border-[#E0E3EB] px-1.5 py-0.5 text-[11px] font-medium text-[#787B86]">
                            {trade.timeframe}
                          </span>
                        )}
                        {trade.needs_review && (
                          <span
                            title="Needs review"
                            className="inline-flex items-center gap-1 rounded bg-[#FEF3C7] border border-[#F59E0B]/30 px-1.5 py-0.5 text-[10px] font-medium text-[#B45309]"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            Review
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {trade.direction ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold uppercase ${
                            isLong
                              ? 'bg-[#E6F5F2] text-[#089981]'
                              : isShort
                                ? 'bg-[#FDECEF] text-[#F23645]'
                                : 'bg-[#F0F3FA] text-[#787B86]'
                          }`}
                        >
                          {isLong && <ArrowUpRight className="h-3 w-3" />}
                          {isShort && <ArrowDownRight className="h-3 w-3" />}
                          {trade.direction}
                        </span>
                      ) : (
                        <span className="text-[#787B86]">—</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right text-[#131722] tabular-nums whitespace-nowrap">
                      {formatPrice(trade.entry)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#F23645] tabular-nums whitespace-nowrap">
                      {formatPrice(trade.stop_loss)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#089981] tabular-nums whitespace-nowrap">
                      {formatPrice(trade.take_profit)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-[#131722] tabular-nums whitespace-nowrap">
                      {formatRatio(trade.risk_reward)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#787B86] tabular-nums whitespace-nowrap">
                      {formatPercent(trade.move_pct)}
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium capitalize ${getStatusBadgeClasses(
                          trade.status
                        )}`}
                      >
                        {trade.status || 'unset'}
                      </span>
                    </td>

                    <td
                      className={`py-2.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap ${pnlColor}`}
                    >
                      {formatCurrency(trade.pnl)}
                    </td>

                    <td className="py-2.5 px-3 max-w-[180px]">
                      {trade.tags && trade.tags.length > 0 ? (
                        <div className="flex items-center gap-1 flex-wrap">
                          {trade.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded bg-[#F0F3FA] border border-[#E0E3EB] px-1.5 py-0.5 text-[11px] text-[#131722]"
                            >
                              {tag}
                            </span>
                          ))}
                          {trade.tags.length > 2 && (
                            <span className="text-[11px] text-[#787B86] tabular-nums">
                              +{trade.tags.length - 2}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#787B86]">—</span>
                      )}
                    </td>

                    <td className="py-2.5 pl-3 pr-4 text-right text-[#787B86] tabular-nums whitespace-nowrap">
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
