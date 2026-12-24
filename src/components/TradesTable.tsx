import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Download,
  RefreshCw,
  Search,
  Upload,
} from 'lucide-react';
import type { Trade, TradeStatus } from '../types/trade';
import type { FeeMode, PersonaId } from '../lib/storage';
import { getPersonaCopy } from '../lib/personas';
import {
  detectTiltTradeIds,
  formatRMultiple,
  getEffectivePnl,
  getTradeRValue,
} from '../lib/analytics';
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
  feeMode: FeeMode;
  persona: PersonaId;
  blurBalance: boolean;
  rOnlyMode: boolean;
  highlightedTradeId: string | null;
  onFilteredIdsChange?: (ids: string[]) => void;
  loading: boolean;
  error: string | null;
  onSelectTrade: (trade: Trade) => void;
  onRefresh: () => void;
  onOpenUpload: () => void;
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = Array.isArray(value) ? value.join('; ') : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function TradesTable({
  trades,
  feeMode,
  persona,
  blurBalance,
  rOnlyMode,
  highlightedTradeId,
  onFilteredIdsChange,
  loading,
  error,
  onSelectTrade,
  onRefresh,
  onOpenUpload,
}: TradesTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TradeStatus>('all');
  const [sideFilter, setSideFilter] = useState<'all' | 'long' | 'short'>('all');
  const [sortBy, setSortBy] = useState<
    'newest' | 'oldest' | 'pnl_high' | 'pnl_low' | 'rr_high' | 'symbol'
  >('newest');

  const tiltTradeIds = useMemo(() => detectTiltTradeIds(trades), [trades]);

  const filteredTrades = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = trades.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (sideFilter !== 'all' && t.direction?.toLowerCase() !== sideFilter) return false;
      if (!q) return true;
      const inTicker = t.ticker?.toLowerCase().includes(q) ?? false;
      const inTf = t.timeframe?.toLowerCase().includes(q) ?? false;
      const inSetup = t.setup_tag?.toLowerCase().includes(q) ?? false;
      const inNotes = t.notes?.toLowerCase().includes(q) ?? false;
      const inTags = (t.tags ?? []).some((tag) => tag.toLowerCase().includes(q));
      return inTicker || inTf || inSetup || inNotes || inTags;
    });

    return [...list].sort((a, b) => {
      const dateA = new Date(a.visible_date || a.created_at).getTime();
      const dateB = new Date(b.visible_date || b.created_at).getTime();
      switch (sortBy) {
        case 'oldest':
          return dateA - dateB;
        case 'pnl_high':
          return (getEffectivePnl(b, feeMode) ?? -Infinity) - (getEffectivePnl(a, feeMode) ?? -Infinity);
        case 'pnl_low':
          return (getEffectivePnl(a, feeMode) ?? Infinity) - (getEffectivePnl(b, feeMode) ?? Infinity);
        case 'rr_high':
          return (b.risk_reward ?? -Infinity) - (a.risk_reward ?? -Infinity);
        case 'symbol':
          return (a.ticker ?? '').localeCompare(b.ticker ?? '');
        case 'newest':
        default:
          return dateB - dateA;
      }
    });
  }, [trades, search, statusFilter, sideFilter, sortBy, feeMode]);

  useEffect(() => {
    onFilteredIdsChange?.(filteredTrades.map((t) => t.id));
  }, [filteredTrades, onFilteredIdsChange]);

  function handleExportCsv() {
    const headers = [
      'Date',
      'Ticker',
      'Timeframe',
      'Direction',
      'Entry',
      'Stop Loss',
      'Take Profit',
      'R:R',
      'Move %',
      'Status',
      'PnL',
      'Fee',
      'Hold (min)',
      'Setup Tag',
      'Emotion',
      'Execution Stars',
      'Loss Type',
      'Mistake Tags',
      'What Went Well',
      'Mistake Notes',
      'Notes',
    ];

    const rows = filteredTrades.map((t) => [
      formatDate(t.visible_date || t.created_at),
      t.ticker ?? '',
      t.timeframe ?? '',
      t.direction ?? '',
      t.entry ?? '',
      t.stop_loss ?? '',
      t.take_profit ?? '',
      t.risk_reward ?? '',
      t.move_pct ?? '',
      t.status ?? '',
      t.pnl ?? '',
      t.fee_amount ?? '',
      t.hold_minutes ?? '',
      t.setup_tag ?? '',
      t.emotion ?? '',
      t.execution_stars ?? '',
      t.loss_type ?? '',
      t.mistake_tags ?? [],
      t.what_went_well ?? '',
      t.mistake_notes ?? '',
      t.notes ?? '',
    ]);

    const csvContent = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trade-journal-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const personaCopy = getPersonaCopy(persona);
  const blurClass = !rOnlyMode && blurBalance ? 'blur-sm hover:blur-none transition-all' : '';

  return (
    <section
      id="journal-section"
      className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden"
    >
      {/* Filter & Search Bar */}
      <div className="px-4 py-3 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">Trades</h2>
          <span className="rounded bg-[#F0F3FA] dark:bg-[#131722] border border-[#E0E3EB] dark:border-[#2A2E39] px-2 py-0.5 text-xs font-medium text-[#787B86] tabular-nums">
            {filteredTrades.length}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh trades"
            className="no-print inline-flex items-center justify-center rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] p-1.5 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {filteredTrades.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              title="Export filtered trades as CSV"
              className="no-print inline-flex items-center gap-1 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-2.5 py-1 text-xs font-medium text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </button>
          )}
        </div>

        <div className="no-print flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
          {/* Side & Sort Dropdowns */}
          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <select
              aria-label="Filter by side"
              value={sideFilter}
              onChange={(e) => setSideFilter(e.target.value as 'all' | 'long' | 'short')}
              className="w-full sm:w-auto h-8 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-2.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] focus:border-[#2962FF] focus:outline-none"
            >
              <option value="all">All Sides</option>
              <option value="long">Long</option>
              <option value="short">Short</option>
            </select>

            <select
              aria-label="Sort trades"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | 'newest'
                    | 'oldest'
                    | 'pnl_high'
                    | 'pnl_low'
                    | 'rr_high'
                    | 'symbol'
                )
              }
              className="w-full sm:w-auto h-8 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-2.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] focus:border-[#2962FF] focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="pnl_high">Highest PnL</option>
              <option value="pnl_low">Lowest PnL</option>
              <option value="rr_high">Highest R:R</option>
              <option value="symbol">Symbol (A–Z)</option>
            </select>
          </div>

          {/* Flat Pill Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === 'all'
                  ? 'bg-[#089981]/10 text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                  : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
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
                    ? 'bg-[#089981]/10 text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                    : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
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
              placeholder="Search ticker, setup, tag..."
              className="w-full sm:w-56 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] pl-8 pr-3 py-1.5 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/70 focus:border-[#089981] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="m-4 rounded-md border border-[#F23645]/30 bg-[#FDECEF] dark:bg-[#F23645]/10 px-3.5 py-2.5 text-xs text-[#F23645]">
          Failed to load trades: {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && trades.length === 0 ? (
        <div className="p-4 space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 rounded bg-[#F0F3FA] dark:bg-[#2A2E39]/50 animate-pulse" />
          ))}
        </div>
      ) : filteredTrades.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
            {trades.length === 0 ? personaCopy.emptyTradesTitle : 'No matching trades'}
          </p>
          <p className="mt-1 text-xs text-[#787B86]">
            {trades.length === 0
              ? personaCopy.emptyTradesSubtitle
              : 'Try clearing your search or switching the status filter.'}
          </p>
          {trades.length === 0 && (
            <button
              type="button"
              onClick={onOpenUpload}
              className="no-print mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#2962FF] hover:bg-[#1E53E5] text-white font-medium text-xs px-3.5 py-2 transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              Log Trade
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722]/60 text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
                <th className="py-2.5 pl-4 pr-3">Symbol</th>
                <th className="py-2.5 px-3">Side</th>
                <th className="py-2.5 px-3 text-right">Entry</th>
                <th className="py-2.5 px-3 text-right">Stop Loss</th>
                <th className="py-2.5 px-3 text-right">Take Profit</th>
                <th className="py-2.5 px-3 text-right">R:R</th>
                <th className="py-2.5 px-3 text-right">Move %</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">
                  {rOnlyMode ? 'R-Mult' : feeMode === 'net' ? 'Net PnL' : 'PnL'}
                </th>
                <th className="py-2.5 px-3">Setup / Tags</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E3EB] dark:divide-[#2A2E39] text-xs">
              {filteredTrades.map((trade) => {
                const isLong = trade.direction?.toLowerCase() === 'long';
                const isShort = trade.direction?.toLowerCase() === 'short';
                const displayPnl = getEffectivePnl(trade, feeMode);
                const rVal = getTradeRValue(trade);
                const metricVal = rOnlyMode ? rVal : displayPnl;
                const isTilt = tiltTradeIds.has(trade.id);
                const isHighlighted = highlightedTradeId === trade.id;

                const pnlColor =
                  metricVal === null || metricVal === 0
                    ? 'text-[#131722] dark:text-[#D1D4DC]'
                    : metricVal > 0
                      ? 'text-[#089981] dark:text-[#26A69A]'
                      : 'text-[#F23645]';

                return (
                  <tr
                    key={trade.id}
                    onClick={() => onSelectTrade(trade)}
                    className={`group cursor-pointer transition-colors ${
                      isHighlighted
                        ? 'bg-[#E6F5F2]/70 dark:bg-[#26A69A]/15'
                        : 'even:bg-[#F8F9FD]/50 dark:even:bg-[#131722]/30 hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]/40'
                    }`}
                  >
                    <td className="py-3.5 pl-4 pr-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[#131722] dark:text-[#D1D4DC] group-hover:text-[#089981] dark:group-hover:text-[#26A69A] transition-colors">
                          {trade.ticker || 'UNKNOWN'}
                        </span>
                        {trade.timeframe && (
                          <span className="rounded bg-[#F0F3FA] dark:bg-[#131722] border border-[#E0E3EB] dark:border-[#2A2E39] px-1.5 py-0.5 text-[11px] font-medium text-[#787B86]">
                            {trade.timeframe}
                          </span>
                        )}
                        {trade.needs_review && (
                          <span
                            title="Needs review"
                            className="inline-flex items-center gap-1 rounded bg-[#FEF3C7] dark:bg-[#F59E0B]/15 border border-[#F59E0B]/30 px-1.5 py-0.5 text-[10px] font-medium text-[#B45309] dark:text-[#FBBF24]"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            Review
                          </span>
                        )}
                        {isTilt && (
                          <span
                            title="Logged within 15m of a previous loss"
                            className="inline-flex items-center rounded bg-[#FDECEF] dark:bg-[#F23645]/15 border border-[#F23645]/30 px-1.5 py-0.5 text-[10px] font-semibold text-[#F23645]"
                          >
                            Tilt?
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {trade.direction ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold uppercase ${
                            isLong
                              ? 'bg-[#E6F5F2] text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                              : isShort
                                ? 'bg-[#FDECEF] text-[#F23645] dark:bg-[#F23645]/15 dark:text-[#F23645]'
                                : 'bg-[#F0F3FA] text-[#787B86] dark:bg-[#2A2E39] dark:text-[#9598A1]'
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

                    <td className="py-3.5 px-3 text-right text-[#131722] dark:text-[#D1D4DC] tabular-nums whitespace-nowrap">
                      {formatPrice(trade.entry)}
                    </td>
                    <td className="py-3.5 px-3 text-right text-[#F23645] tabular-nums whitespace-nowrap">
                      {formatPrice(trade.stop_loss)}
                    </td>
                    <td className="py-3.5 px-3 text-right text-[#089981] dark:text-[#26A69A] tabular-nums whitespace-nowrap">
                      {formatPrice(trade.take_profit)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-medium text-[#131722] dark:text-[#D1D4DC] tabular-nums whitespace-nowrap">
                      {formatRatio(trade.risk_reward)}
                    </td>
                    <td className="py-3.5 px-3 text-right text-[#787B86] tabular-nums whitespace-nowrap">
                      {formatPercent(trade.move_pct)}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold uppercase ${getStatusBadgeClasses(
                          trade.status
                        )}`}
                      >
                        {trade.status === 'breakeven' ? 'BE' : trade.status || 'unset'}
                      </span>
                    </td>

                    <td
                      className={`py-3.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap ${pnlColor} ${blurClass}`}
                    >
                      {rOnlyMode ? formatRMultiple(rVal) : formatCurrency(displayPnl)}
                    </td>

                    <td className="py-3.5 px-3 max-w-[190px]">
                      {trade.setup_tag || (trade.tags && trade.tags.length > 0) ? (
                        <div className="flex items-center gap-1 flex-wrap">
                          {trade.setup_tag && (
                            <span className="rounded bg-[#E3ECFF] dark:bg-[#2962FF]/20 border border-[#2962FF]/20 px-1.5 py-0.5 text-[11px] font-medium text-[#2962FF] dark:text-[#5B8DEF]">
                              {trade.setup_tag}
                            </span>
                          )}
                          {(trade.tags ?? []).slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded bg-[#F0F3FA] dark:bg-[#131722] border border-[#E0E3EB] dark:border-[#2A2E39] px-1.5 py-0.5 text-[11px] text-[#131722] dark:text-[#D1D4DC]"
                            >
                              {tag}
                            </span>
                          ))}
                          {(trade.tags?.length ?? 0) > 2 && (
                            <span className="text-[11px] text-[#787B86] tabular-nums">
                              +{(trade.tags?.length ?? 0) - 2}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#787B86]">—</span>
                      )}
                    </td>

                    <td className="py-3.5 pl-3 pr-4 text-right text-[#787B86] tabular-nums whitespace-nowrap">
                      {formatDate(trade.visible_date || trade.created_at)}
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
