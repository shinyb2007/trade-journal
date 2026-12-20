import { ArrowDownRight, ArrowUpRight, Scale, Trophy, Upload } from 'lucide-react';
import type { Trade } from '../types/trade';
import { formatCurrency } from '../lib/format';

interface SummaryCardsProps {
  trades: Trade[];
  onOpenUpload: () => void;
}

export function SummaryCards({ trades, onOpenUpload }: SummaryCardsProps) {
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
    .map((t) => t.pnl)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const hasPnl = pnlValues.length > 0;
  const totalPnl = hasPnl ? pnlValues.reduce((acc, v) => acc + v, 0) : null;

  const isPositivePnl = totalPnl !== null && totalPnl > 0;
  const isNegativePnl = totalPnl !== null && totalPnl < 0;

  return (
    <section
      id="analytics-section"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-4"
    >
      {/* Card 1 (Acid Lime Hero Card): Win Rate % */}
      <div className="xl:col-span-4 rounded-3xl bg-[#C8F135] text-[#0B0D0E] p-6 flex flex-col justify-between shadow-[0_12px_40px_rgba(200,241,53,0.12)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#0B0D0E]/70">
            Win Rate
          </span>
          <div className="h-9 w-9 rounded-2xl bg-[#0B0D0E]/10 flex items-center justify-center text-[#0B0D0E]">
            <Trophy className="h-4 w-4 stroke-[2.2]" />
          </div>
        </div>

        <div className="mt-4">
          <p className="text-4xl font-extrabold tracking-tight font-mono tabular-nums">
            {winRate !== null ? `${winRate.toFixed(1)}%` : '—'}
          </p>
          <p className="mt-1 text-xs font-semibold text-[#0B0D0E]/70">
            {decided > 0 ? `${wins}W · ${losses}L across ${decided} closed` : 'No closed trades yet'}
          </p>
        </div>

        {/* Animated Pill Progress Bar */}
        <div className="mt-5">
          <div className="h-2.5 w-full rounded-full bg-[#0B0D0E]/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0B0D0E] animate-progress-fill"
              style={{ width: `${Math.min(100, Math.max(0, winRate ?? 0))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Card 2 (Crisp Off-White Contrast Card): Total PnL */}
      <div
        className={`xl:col-span-3 rounded-3xl p-6 flex flex-col justify-between border ${
          isNegativePnl
            ? 'bg-[#FFF5F6] border-rose-200 text-[#0B0D0E]'
            : isPositivePnl
              ? 'bg-[#F5F7F2] border-[#C8F135]/40 text-[#0B0D0E]'
              : 'bg-[#F5F7F2] border-white/20 text-[#0B0D0E]'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#0B0D0E]/65">
            Total PnL
          </span>
          <span
            className={`inline-flex items-center justify-center h-8 w-8 rounded-full ${
              isPositivePnl
                ? 'bg-emerald-500/20 text-emerald-700'
                : isNegativePnl
                  ? 'bg-rose-500/20 text-rose-700'
                  : 'bg-[#0B0D0E]/10 text-[#0B0D0E]'
            }`}
          >
            {isNegativePnl ? (
              <ArrowDownRight className="h-4 w-4 stroke-[2.5]" />
            ) : (
              <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
            )}
          </span>
        </div>

        <div className="mt-4">
          <p
            className={`text-3xl font-extrabold tracking-tight font-mono tabular-nums ${
              isPositivePnl
                ? 'text-emerald-700'
                : isNegativePnl
                  ? 'text-rose-600'
                  : 'text-[#0B0D0E]'
            }`}
          >
            {hasPnl ? formatCurrency(totalPnl) : '—'}
          </p>
          <p className="mt-1 text-xs font-medium text-[#0B0D0E]/60">
            {hasPnl ? `${pnlValues.length} trades with PnL` : 'Log PnL in trade drawer'}
          </p>
        </div>
      </div>

      {/* Card 3 (Dark Bento Card): Avg R:R with Animated SVG Sparkline */}
      <div className="xl:col-span-3 bento-card rounded-3xl p-6 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Avg R:R
          </span>
          <div className="h-8 w-8 rounded-2xl bg-white/5 flex items-center justify-center text-[#C8F135]">
            <Scale className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-3xl font-bold tracking-tight text-slate-50 font-mono tabular-nums">
              {avgRR !== null ? `${avgRR.toFixed(2)}R` : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {rrValues.length > 0 ? `${rrValues.length} setups` : 'No R:R data'}
            </p>
          </div>

          <svg viewBox="0 0 96 36" className="w-24 h-9 overflow-visible shrink-0" aria-hidden="true">
            <path
              d="M 2 28 C 18 26, 24 14, 38 18 C 52 22, 60 6, 74 10 C 84 13, 90 4, 94 3"
              fill="none"
              stroke="#C8F135"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="animate-spark-draw"
            />
            <circle cx="94" cy="3" r="3" fill="#C8F135" />
          </svg>
        </div>
      </div>

      {/* Card 4 (Dark Bento Card): Total Trades + Quick Upload CTA */}
      <div className="xl:col-span-2 bento-card rounded-3xl p-6 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Trades
          </span>
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
        </div>

        <div className="mt-3">
          <p className="text-3xl font-bold tracking-tight text-slate-50 font-mono tabular-nums">
            {totalTrades}
          </p>
          <button
            type="button"
            onClick={onOpenUpload}
            className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white/5 hover:bg-[#C8F135] text-slate-200 hover:text-[#0B0D0E] border border-white/10 hover:border-transparent py-2 px-3 text-xs font-semibold transition-all"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>New Trade</span>
          </button>
        </div>
      </div>
    </section>
  );
}
