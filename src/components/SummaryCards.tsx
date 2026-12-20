import { Activity, DollarSign, Scale, Trophy } from 'lucide-react';
import type { Trade } from '../types/trade';
import { formatCurrency } from '../lib/format';

interface SummaryCardsProps {
  trades: Trade[];
}

export function SummaryCards({ trades }: SummaryCardsProps) {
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

  const pnlColorClass =
    totalPnl === null || totalPnl === 0
      ? 'text-slate-100'
      : totalPnl > 0
        ? 'text-emerald-400'
        : 'text-rose-400';

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Total Trades
          </span>
          <div className="h-8 w-8 rounded-lg bg-slate-800/80 flex items-center justify-center text-slate-300">
            <Activity className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-100 tabular-nums">
          {totalTrades}
        </p>
        <p className="mt-1 text-xs text-slate-500">Logged chart setups</p>
      </div>

      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Win Rate
          </span>
          <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
            <Trophy className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-100 tabular-nums">
          {winRate !== null ? `${winRate.toFixed(1)}%` : '—'}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {decided > 0 ? `${wins}W · ${losses}L (${decided} closed)` : 'No closed wins/losses yet'}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Avg R:R
          </span>
          <div className="h-8 w-8 rounded-lg bg-sky-500/10 flex items-center justify-center text-sky-400">
            <Scale className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-100 tabular-nums">
          {avgRR !== null ? `${avgRR.toFixed(2)}R` : '—'}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {rrValues.length > 0 ? `Across ${rrValues.length} trades` : 'No R:R data yet'}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Total PnL
          </span>
          <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
            <DollarSign className="h-4 w-4" />
          </div>
        </div>
        <p className={`mt-3 text-2xl font-semibold tracking-tight tabular-nums ${pnlColorClass}`}>
          {hasPnl ? formatCurrency(totalPnl) : '—'}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {hasPnl ? `${pnlValues.length} trades with PnL` : 'No PnL recorded yet'}
        </p>
      </div>
    </section>
  );
}
