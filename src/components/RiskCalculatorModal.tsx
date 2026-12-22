import { useEffect, useState } from 'react';
import { AlertTriangle, Calculator, X } from 'lucide-react';
import type { Trade } from '../types/trade';
import type { FeeMode } from '../lib/storage';
import { getConsecutiveLosses, getCurrentDrawdownPct } from '../lib/analytics';
import { formatCurrency } from '../lib/format';

interface RiskCalculatorModalProps {
  isOpen: boolean;
  trades: Trade[];
  feeMode: FeeMode;
  onClose: () => void;
}

export function RiskCalculatorModal({
  isOpen,
  trades,
  feeMode,
  onClose,
}: RiskCalculatorModalProps) {
  const [accountBalance, setAccountBalance] = useState('10000');
  const [riskPct, setRiskPct] = useState('1');
  const [entryPrice, setEntryPrice] = useState('');
  const [stopPrice, setStopPrice] = useState('');

  const computedDrawdown = getCurrentDrawdownPct(trades, feeMode);
  const [drawdownInput, setDrawdownInput] = useState(() => String(computedDrawdown));

  useEffect(() => {
    if (isOpen) {
      setDrawdownInput(String(getCurrentDrawdownPct(trades, feeMode)));
    }
  }, [isOpen, trades, feeMode]);

  if (!isOpen) return null;

  const consecutiveLosses = getConsecutiveLosses(trades);

  const balanceNum = Number(accountBalance);
  const riskNum = Number(riskPct);
  const entryNum = Number(entryPrice);
  const stopNum = Number(stopPrice);

  const validRisk =
    Number.isFinite(balanceNum) &&
    balanceNum > 0 &&
    Number.isFinite(riskNum) &&
    riskNum > 0;
  const maxRisk = validRisk ? (balanceNum * riskNum) / 100 : null;

  const validPrices =
    entryPrice.trim() !== '' &&
    stopPrice.trim() !== '' &&
    Number.isFinite(entryNum) &&
    Number.isFinite(stopNum) &&
    entryNum > 0 &&
    stopNum > 0 &&
    entryNum !== stopNum;
  const stopDistance = validPrices ? Math.abs(entryNum - stopNum) : null;
  const suggestedQty =
    maxRisk !== null && stopDistance !== null && stopDistance > 0
      ? maxRisk / stopDistance
      : null;

  const ddPctNum = Number(drawdownInput);
  const validDd = Number.isFinite(ddPctNum) && ddPctNum > 0 && ddPctNum < 100;
  const recoveryPct = validDd
    ? ((ddPctNum / 100) / (1 - ddPctNum / 100)) * 100
    : ddPctNum === 0
      ? 0
      : null;

  function applyHalfRisk() {
    if (Number.isFinite(riskNum) && riskNum > 0) {
      setRiskPct(String(Number((riskNum / 2).toFixed(3))));
    } else {
      setRiskPct('0.5');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#131722]/50 dark:bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="risk-calc-title"
        className="w-full max-w-lg bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[#089981] dark:text-[#26A69A]" />
            <h2 id="risk-calc-title" className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
              Risk &amp; Reality Check Calculator
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[85vh] overflow-y-auto">
          {/* Consecutive-Loss Half-Risk Warning */}
          {consecutiveLosses >= 2 && (
            <div className="rounded-md border border-[#F59E0B]/30 bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-3.5 py-2.5 text-xs text-[#92400E] dark:text-[#FBBF24] flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {consecutiveLosses} consecutive losses detected
                  </p>
                  <p className="mt-0.5 opacity-90">
                    Consider cutting risk in half ({Number.isFinite(riskNum) && riskNum > 0 ? `${(riskNum / 2).toFixed(2)}%` : '0.5%'}) until you log a clean win.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={applyHalfRisk}
                className="shrink-0 rounded border border-[#F59E0B]/40 bg-white/80 dark:bg-[#131722] px-2.5 py-1 text-[11px] font-semibold text-[#92400E] dark:text-[#FBBF24] hover:bg-white transition-colors"
              >
                Half Risk
              </button>
            </div>
          )}

          {/* Section 1: Position Size Calculator */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
              Position Size Calculator
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="calc-balance" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Account Balance ($)
                </label>
                <input
                  id="calc-balance"
                  type="number"
                  step="any"
                  min="0"
                  value={accountBalance}
                  onChange={(e) => setAccountBalance(e.target.value)}
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-sm tabular-nums text-[#131722] dark:text-[#D1D4DC] focus:border-[#089981] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="calc-risk" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Risk %
                </label>
                <input
                  id="calc-risk"
                  type="number"
                  step="any"
                  min="0"
                  value={riskPct}
                  onChange={(e) => setRiskPct(e.target.value)}
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-sm tabular-nums text-[#131722] dark:text-[#D1D4DC] focus:border-[#089981] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="calc-entry" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Entry Price
                </label>
                <input
                  id="calc-entry"
                  type="number"
                  step="any"
                  min="0"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  placeholder="e.g. 150.00"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-sm tabular-nums text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="calc-stop" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Stop Loss Price
                </label>
                <input
                  id="calc-stop"
                  type="number"
                  step="any"
                  min="0"
                  value={stopPrice}
                  onChange={(e) => setStopPrice(e.target.value)}
                  placeholder="e.g. 147.50"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-sm tabular-nums text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] grid grid-cols-3 divide-x divide-[#E0E3EB] dark:divide-[#2A2E39]">
              <div className="px-3 py-2.5">
                <div className="text-[10px] font-medium uppercase tracking-wider text-[#787B86]">
                  Max Risk
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#F23645]">
                  {maxRisk !== null ? formatCurrency(maxRisk).replace('+', '') : '—'}
                </div>
              </div>

              <div className="px-3 py-2.5">
                <div className="text-[10px] font-medium uppercase tracking-wider text-[#787B86]">
                  Stop Distance
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                  {stopDistance !== null ? stopDistance.toFixed(4).replace(/\.?0+$/, '') : '—'}
                </div>
              </div>

              <div className="px-3 py-2.5">
                <div className="text-[10px] font-medium uppercase tracking-wider text-[#787B86]">
                  Suggested Qty
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#089981] dark:text-[#26A69A]">
                  {suggestedQty !== null
                    ? suggestedQty >= 100
                      ? suggestedQty.toFixed(2)
                      : suggestedQty.toFixed(4).replace(/\.?0+$/, '')
                    : '—'}
                </div>
              </div>
            </div>
          </div>

          <hr className="border-[#E0E3EB] dark:border-[#2A2E39]" />

          {/* Section 2: Drawdown Recovery % Math */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
                Drawdown Recovery Math
              </h3>
              <span className="text-[11px] text-[#787B86] tabular-nums">
                Current Equity DD: <strong className="text-[#131722] dark:text-[#D1D4DC]">{computedDrawdown}%</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label htmlFor="calc-dd" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Drawdown %
                </label>
                <input
                  id="calc-dd"
                  type="number"
                  step="any"
                  min="0"
                  max="99.9"
                  value={drawdownInput}
                  onChange={(e) => setDrawdownInput(e.target.value)}
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-sm tabular-nums text-[#131722] dark:text-[#D1D4DC] focus:border-[#089981] focus:outline-none"
                />
              </div>

              <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-3 py-2">
                <div className="text-[10px] font-medium uppercase tracking-wider text-[#787B86]">
                  Gain Needed to Breakeven
                </div>
                <div className="mt-0.5 text-base font-semibold tabular-nums text-[#2962FF] dark:text-[#5B8DEF]">
                  {recoveryPct !== null ? `+${recoveryPct.toFixed(1)}%` : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] hover:bg-[#F0F3FA] dark:hover:bg-[#2A2E39] px-4 py-1.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
