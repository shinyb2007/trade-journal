import type { Trade } from '../types/trade';
import type { FeeMode } from '../lib/storage';
import {
  formatRMultiple,
  getCurrentDrawdownPct,
  getEffectivePnl,
  getTradeRValue,
} from '../lib/analytics';
import { formatCurrency } from '../lib/format';

interface SummaryCardsProps {
  trades: Trade[];
  feeMode: FeeMode;
  blurBalance: boolean;
  rOnlyMode: boolean;
  onChangeFeeMode: (mode: FeeMode) => void;
}

export function SummaryCards({
  trades,
  feeMode,
  blurBalance,
  rOnlyMode,
  onChangeFeeMode,
}: SummaryCardsProps) {
  const totalTrades = trades.length;

  const wins = trades.filter((t) => t.status === 'win').length;
  const losses = trades.filter((t) => t.status === 'loss').length;
  const decided = wins + losses;
  const winRate = decided > 0 ? (wins / decided) * 100 : null;

  const rrValues = trades
    .map((t) => t.risk_reward)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const avgRR =
    rrValues.length > 0 ? rrValues.reduce((acc, v) => acc + v, 0) / rrValues.length : null;

  const pnlValues = trades
    .map((t) => getEffectivePnl(t, feeMode))
    .filter((v): v is number => v !== null);
  const hasPnl = pnlValues.length > 0;
  const totalPnl = hasPnl ? pnlValues.reduce((acc, v) => acc + v, 0) : null;

  const rValues = trades
    .map((t) => getTradeRValue(t))
    .filter((v): v is number => v !== null);
  const hasR = rValues.length > 0;
  const totalR = hasR ? rValues.reduce((acc, v) => acc + v, 0) : null;

  const drawdownPct = getCurrentDrawdownPct(trades, feeMode);

  const displayMetric = rOnlyMode ? totalR : totalPnl;
  const pnlColorClass =
    displayMetric === null || displayMetric === 0
      ? 'text-[#131722] dark:text-[#D1D4DC]'
      : displayMetric > 0
        ? 'text-[#089981] dark:text-[#26A69A]'
        : 'text-[#F23645]';

  const blurClass = !rOnlyMode && blurBalance ? 'blur-sm hover:blur-none transition-all' : '';

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Card 1: Net/Gross PnL (Teal/Green top bar) */}
      <div className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] border-t-2 border-t-[#089981] dark:border-t-[#26A69A] rounded-lg p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
            {rOnlyMode ? 'Net R-Multiple' : feeMode === 'net' ? 'Net PnL' : 'Gross PnL'}
          </span>
          {!rOnlyMode && (
            <div className="no-print inline-flex rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F0F3FA] dark:bg-[#131722] p-0.5 text-[10px] font-medium">
              <button
                type="button"
                onClick={() => onChangeFeeMode('gross')}
                className={`rounded px-1.5 py-0.5 transition-colors ${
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
                className={`rounded px-1.5 py-0.5 transition-colors ${
                  feeMode === 'net'
                    ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC]'
                    : 'text-[#787B86]'
                }`}
              >
                Net
              </button>
            </div>
          )}
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className={`text-2xl font-semibold tracking-tight tabular-nums ${pnlColorClass} ${blurClass}`}>
            {rOnlyMode
              ? hasR
                ? formatRMultiple(totalR)
                : '—'
              : hasPnl
                ? formatCurrency(totalPnl)
                : '—'}
          </span>
          <span className="text-xs text-[#787B86] tabular-nums">
            {rOnlyMode
              ? hasR
                ? `${rValues.length} closed`
                : 'No closed'
              : hasPnl
                ? `${pnlValues.length} logged`
                : 'No PnL'}
          </span>
        </div>
      </div>

      {/* Card 2: Win Rate (Teal/Green top bar) */}
      <div className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] border-t-2 border-t-[#089981] dark:border-t-[#26A69A] rounded-lg p-5">
        <div className="text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
          Win Rate
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight text-[#131722] dark:text-[#D1D4DC] tabular-nums">
            {winRate !== null ? `${winRate.toFixed(1)}%` : '—'}
          </span>
          <span className="text-xs text-[#787B86] tabular-nums">
            {decided > 0 ? `${wins}W / ${losses}L` : 'No closed'}
          </span>
        </div>
      </div>

      {/* Card 3: Avg R:R (Blue top bar) */}
      <div className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] border-t-2 border-t-[#2962FF] rounded-lg p-5">
        <div className="text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
          Avg R:R
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight text-[#131722] dark:text-[#D1D4DC] tabular-nums">
            {avgRR !== null ? `${avgRR.toFixed(2)}R` : '—'}
          </span>
          <span className="text-xs text-[#787B86] tabular-nums">
            {rrValues.length > 0 ? `${rrValues.length} setups` : 'No data'}
          </span>
        </div>
      </div>

      {/* Card 4: Total Trades / Drawdown (Coral top bar) */}
      <div className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] border-t-2 border-t-[#F23645] rounded-lg p-5">
        <div className="text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
          Total Trades
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight text-[#131722] dark:text-[#D1D4DC] tabular-nums">
            {totalTrades}
          </span>
          <span className="text-xs text-[#787B86] tabular-nums">
            {drawdownPct > 0 ? `DD ${drawdownPct}%` : 'Logged setups'}
          </span>
        </div>
      </div>
    </section>
  );
}
