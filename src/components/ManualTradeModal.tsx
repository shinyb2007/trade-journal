import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  ImagePlus,
  Loader2,
  PenLine,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { SUPABASE_URL, isSupabaseConfigured, supabase } from '../lib/supabase';
import { downscaleImageToBase64 } from '../lib/image';
import { setLocalChartImage } from '../lib/storage';
import {
  EMOTION_PRESETS,
  MISTAKE_PRESETS,
  SETUP_TAG_PRESETS,
  formatRatio,
} from '../lib/format';
import { toLocalDayKey } from '../lib/analytics';
import type { TradeStatus } from '../types/trade';

const TIMEFRAMES = ['1m', '5m', '15m', '1H', '4H', '1D'] as const;
const OUTCOMES: { value: Exclude<TradeStatus, 'unset'>; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'win', label: 'Win' },
  { value: 'loss', label: 'Loss' },
  { value: 'breakeven', label: 'BE' },
];

interface ManualTradeModalProps {
  isOpen: boolean;
  userId: string;
  accessToken: string;
  onClose: () => void;
  onSuccess: () => void;
  onSavedLoss?: () => void;
}

async function computeManualHash(seed: string): Promise<string> {
  const data = new TextEncoder().encode(seed);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function ManualTradeModal({
  isOpen,
  userId,
  accessToken,
  onClose,
  onSuccess,
  onSavedLoss,
}: ManualTradeModalProps) {
  const [ticker, setTicker] = useState('');
  const [timeframe, setTimeframe] = useState<string>('15m');
  const [direction, setDirection] = useState<'long' | 'short'>('long');
  const [entryInput, setEntryInput] = useState('');
  const [slInput, setSlInput] = useState('');
  const [tpInput, setTpInput] = useState('');

  const [outcome, setOutcome] = useState<Exclude<TradeStatus, 'unset'>>('open');
  const [lossType, setLossType] = useState<'good_loss' | 'bad_loss' | null>(null);
  const [pnlInput, setPnlInput] = useState('');
  const [feeInput, setFeeInput] = useState('');
  const [holdInput, setHoldInput] = useState('');

  const [setupTag, setSetupTag] = useState('');
  const [emotion, setEmotion] = useState<string | null>(null);
  const [mistakeTags, setMistakeTags] = useState<string[]>([]);
  const [executionStars, setExecutionStars] = useState<number | null>(null);
  const [reflectionNote, setReflectionNote] = useState('');
  const [chartPreviewUrl, setChartPreviewUrl] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTicker('');
      setTimeframe('15m');
      setDirection('long');
      setEntryInput('');
      setSlInput('');
      setTpInput('');
      setOutcome('open');
      setLossType(null);
      setPnlInput('');
      setFeeInput('');
      setHoldInput('');
      setSetupTag('');
      setEmotion(null);
      setMistakeTags([]);
      setExecutionStars(null);
      setReflectionNote('');
      setChartPreviewUrl(null);
      setError(null);
    }
  }, [isOpen]);

  // Live auto-computed R:R and Move %
  const { computedRR, computedMovePct } = useMemo(() => {
    const e = Number(entryInput);
    const sl = Number(slInput);
    const tp = Number(tpInput);
    const valid =
      entryInput.trim() !== '' &&
      slInput.trim() !== '' &&
      tpInput.trim() !== '' &&
      Number.isFinite(e) &&
      Number.isFinite(sl) &&
      Number.isFinite(tp) &&
      e > 0 &&
      e !== sl;

    if (!valid) return { computedRR: null, computedMovePct: null };
    const risk = Math.abs(e - sl);
    const reward = Math.abs(tp - e);
    const rr = risk > 0 ? Number((reward / risk).toFixed(2)) : null;
    const rawMove = direction === 'long' ? ((tp - e) / e) * 100 : ((e - tp) / e) * 100;
    return {
      computedRR: rr,
      computedMovePct: Number(rawMove.toFixed(2)),
    };
  }, [entryInput, slInput, tpInput, direction]);

  if (!isOpen) return null;

  function toggleMistake(tag: string) {
    setMistakeTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanTicker = ticker.trim().toUpperCase();
    if (!cleanTicker) {
      setError('Symbol / Ticker is required.');
      return;
    }

    const entry = entryInput.trim() ? Number(entryInput) : null;
    const stopLoss = slInput.trim() ? Number(slInput) : null;
    const takeProfit = tpInput.trim() ? Number(tpInput) : null;
    const pnl = outcome !== 'open' && pnlInput.trim() ? Number(pnlInput) : null;
    const fee = feeInput.trim() ? Number(feeInput) : null;
    const hold = holdInput.trim() ? Math.round(Number(holdInput)) : null;

    if (
      (entry !== null && !Number.isFinite(entry)) ||
      (stopLoss !== null && !Number.isFinite(stopLoss)) ||
      (takeProfit !== null && !Number.isFinite(takeProfit)) ||
      (pnl !== null && !Number.isFinite(pnl)) ||
      (fee !== null && (!Number.isFinite(fee) || fee < 0)) ||
      (hold !== null && (!Number.isFinite(hold) || hold < 0))
    ) {
      setError('Please enter valid numbers for price, PnL, fee, and hold time.');
      return;
    }

    setSaving(true);
    try {
      const imageHash = await computeManualHash(
        `manual-${userId}-${Date.now()}-${cleanTicker}-${Math.random()}`
      );
      const trimmedNote = reflectionNote.trim();
      const isPositiveNote = outcome === 'win' || outcome === 'open';

      const payload = {
        user_id: userId,
        ticker: cleanTicker,
        timeframe,
        direction,
        entry,
        stop_loss: stopLoss,
        take_profit: takeProfit,
        risk_reward: computedRR,
        move_pct: computedMovePct,
        visible_date: toLocalDayKey(new Date()),
        status: outcome,
        loss_type: outcome === 'loss' ? lossType : null,
        pnl,
        fee_amount: fee,
        hold_minutes: hold,
        setup_tag: setupTag.trim() || null,
        emotion,
        mistake_tags: mistakeTags,
        execution_stars: executionStars,
        what_went_well: isPositiveNote ? trimmedNote : '',
        mistake_notes: !isPositiveNote ? trimmedNote : '',
        notes: '',
        image_path: 'manual',
        image_hash: imageHash,
        needs_review: false,
      };

      const { data: insertedRow, error: insertError } = await supabase
        .from('trades')
        .insert(payload)
        .select()
        .single();

      if (!insertError && insertedRow?.id && chartPreviewUrl) {
        setLocalChartImage(insertedRow.id, chartPreviewUrl);
      }

      if (insertError) {
        // Fallback: if direct client INSERT is restricted by RLS, try Edge Function manual mode
        if (isSupabaseConfigured && SUPABASE_URL) {
          const endpoint = `${SUPABASE_URL.replace(/\/+$/, '')}/functions/v1/analyze-trade`;
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ manual: true, ...payload }),
          });
          if (!res.ok) {
            throw new Error(insertError.message);
          }
        } else {
          throw insertError;
        }
      }

      if (outcome === 'loss') {
        onSavedLoss?.();
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save manual trade.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#131722]/50 dark:bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manual-trade-title"
        className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PenLine className="h-4 w-4 text-[#089981] dark:text-[#26A69A]" />
            <h2 id="manual-trade-title" className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
              Manual Trade Entry
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Symbol, Timeframe, Direction */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-4">
                <label htmlFor="manual-ticker" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Symbol / Ticker *
                </label>
                <input
                  id="manual-ticker"
                  type="text"
                  required
                  maxLength={20}
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value)}
                  placeholder="e.g. NVDA or BTCUSDT"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-sm font-semibold uppercase text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Timeframe
                </label>
                <div className="flex flex-wrap gap-1">
                  {TIMEFRAMES.map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setTimeframe(tf)}
                      className={`rounded border px-2 py-1 text-xs font-medium transition-colors ${
                        timeframe === tf
                          ? 'border-[#2962FF] bg-[#E3ECFF] text-[#2962FF] dark:bg-[#2962FF]/20 dark:text-[#5B8DEF]'
                          : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86]'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Direction
                </label>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setDirection('long')}
                    className={`inline-flex items-center justify-center gap-1 rounded border py-1.5 text-xs font-semibold transition-colors ${
                      direction === 'long'
                        ? 'border-[#089981] bg-[#E6F5F2] text-[#089981] dark:border-[#26A69A] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                        : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86]'
                    }`}
                  >
                    <ArrowUpRight className="h-3 w-3" />
                    LONG
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection('short')}
                    className={`inline-flex items-center justify-center gap-1 rounded border py-1.5 text-xs font-semibold transition-colors ${
                      direction === 'short'
                        ? 'border-[#F23645] bg-[#FDECEF] text-[#F23645] dark:bg-[#F23645]/15'
                        : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86]'
                    }`}
                  >
                    <ArrowDownRight className="h-3 w-3" />
                    SHORT
                  </button>
                </div>
              </div>
            </div>

            {/* Entry, SL, TP + Live R:R */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label htmlFor="manual-entry" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Entry
                </label>
                <input
                  id="manual-entry"
                  type="number"
                  step="any"
                  value={entryInput}
                  onChange={(e) => setEntryInput(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-xs tabular-nums text-[#131722] dark:text-[#D1D4DC] focus:border-[#089981] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="manual-sl" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Stop Loss
                </label>
                <input
                  id="manual-sl"
                  type="number"
                  step="any"
                  value={slInput}
                  onChange={(e) => setSlInput(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-xs tabular-nums text-[#F23645] focus:border-[#F23645] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="manual-tp" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Take Profit
                </label>
                <input
                  id="manual-tp"
                  type="number"
                  step="any"
                  value={tpInput}
                  onChange={(e) => setTpInput(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-xs tabular-nums text-[#089981] dark:text-[#26A69A] focus:border-[#089981] focus:outline-none"
                />
              </div>

              <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-3 py-1.5">
                <div className="text-[10px] font-medium uppercase tracking-wider text-[#787B86]">
                  Live R:R
                </div>
                <div className="text-sm font-semibold tabular-nums text-[#2962FF] dark:text-[#5B8DEF]">
                  {formatRatio(computedRR)}
                </div>
              </div>
            </div>

            {/* Outcome, Loss Type, PnL, Fee, Hold */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6">
                <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Outcome
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {OUTCOMES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setOutcome(opt.value);
                        if (opt.value !== 'loss') setLossType(null);
                      }}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        outcome === opt.value
                          ? 'border-[#089981] bg-[#089981] text-white dark:border-[#26A69A] dark:bg-[#26A69A]'
                          : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="manual-pnl" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  PnL ($)
                </label>
                <input
                  id="manual-pnl"
                  type="number"
                  step="any"
                  disabled={outcome === 'open'}
                  value={pnlInput}
                  onChange={(e) => setPnlInput(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] disabled:opacity-40 px-2.5 py-1.5 text-xs tabular-nums text-[#131722] dark:text-[#D1D4DC] focus:border-[#089981] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="manual-fee" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Fee ($)
                </label>
                <input
                  id="manual-fee"
                  type="number"
                  step="any"
                  min="0"
                  value={feeInput}
                  onChange={(e) => setFeeInput(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-2.5 py-1.5 text-xs tabular-nums text-[#131722] dark:text-[#D1D4DC] focus:border-[#089981] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="manual-hold" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Hold (m)
                </label>
                <input
                  id="manual-hold"
                  type="number"
                  min="0"
                  value={holdInput}
                  onChange={(e) => setHoldInput(e.target.value)}
                  placeholder="30"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-2.5 py-1.5 text-xs tabular-nums text-[#131722] dark:text-[#D1D4DC] focus:border-[#089981] focus:outline-none"
                />
              </div>
            </div>

            {outcome === 'loss' && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#787B86]">Loss Type:</span>
                <button
                  type="button"
                  onClick={() => setLossType(lossType === 'good_loss' ? null : 'good_loss')}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    lossType === 'good_loss'
                      ? 'border-[#089981] bg-[#E6F5F2] text-[#089981] dark:border-[#26A69A] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                      : 'border-[#E0E3EB] dark:border-[#2A2E39] text-[#787B86]'
                  }`}
                >
                  Good Loss
                </button>
                <button
                  type="button"
                  onClick={() => setLossType(lossType === 'bad_loss' ? null : 'bad_loss')}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    lossType === 'bad_loss'
                      ? 'border-[#F23645]/40 bg-[#FDECEF] text-[#F23645] dark:bg-[#F23645]/15'
                      : 'border-[#E0E3EB] dark:border-[#2A2E39] text-[#787B86]'
                  }`}
                >
                  Bad Loss
                </button>
              </div>
            )}

            {/* Setup Tag */}
            <div>
              <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                Setup Tag
              </label>
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {SETUP_TAG_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSetupTag(setupTag === preset ? '' : preset)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                      setupTag === preset
                        ? 'border-[#2962FF] bg-[#E3ECFF] text-[#2962FF] dark:bg-[#2962FF]/20 dark:text-[#5B8DEF]'
                        : 'border-[#E0E3EB] dark:border-[#2A2E39] text-[#787B86]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={setupTag}
                onChange={(e) => setSetupTag(e.target.value)}
                placeholder="Custom setup tag..."
                className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-xs text-[#131722] dark:text-[#D1D4DC] focus:border-[#089981] focus:outline-none"
              />
            </div>

            {/* Emotion & Execution Stars */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
              <div className="sm:col-span-8">
                <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Emotion
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {EMOTION_PRESETS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEmotion(emotion === em ? null : em)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                        emotion === em
                          ? 'border-[#089981] bg-[#E6F5F2] text-[#089981] dark:border-[#26A69A] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                          : 'border-[#E0E3EB] dark:border-[#2A2E39] text-[#787B86]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Execution Stars
                </label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((stars) => {
                    const filled = executionStars !== null && stars <= executionStars;
                    return (
                      <button
                        key={stars}
                        type="button"
                        onClick={() =>
                          setExecutionStars(executionStars === stars ? null : stars)
                        }
                        className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] p-1.5"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            filled ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#787B86]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Mistakes */}
            <div>
              <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                Mistakes
              </label>
              <div className="flex flex-wrap gap-1.5">
                {MISTAKE_PRESETS.map((tag) => {
                  const active = mistakeTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleMistake(tag)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                        active
                          ? 'border-[#F23645]/40 bg-[#FDECEF] dark:bg-[#F23645]/15 text-[#F23645]'
                          : 'border-[#E0E3EB] dark:border-[#2A2E39] text-[#787B86]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reflection Notes */}
            <div>
              <label htmlFor="manual-note" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                Reflection Notes
              </label>
              <textarea
                id="manual-note"
                rows={2}
                maxLength={2000}
                value={reflectionNote}
                onChange={(e) => setReflectionNote(e.target.value)}
                placeholder="Setup trigger, execution quality, or lesson learned..."
                className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none resize-y"
              />
            </div>

            {error && (
              <div className="rounded-md border border-[#F23645]/30 bg-[#FDECEF] dark:bg-[#F23645]/10 px-3 py-2 text-xs text-[#F23645] flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Optional Chart Screenshot */}
            <div>
              <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5">
                Chart Screenshot <span className="text-[#787B86] font-normal">(Optional)</span>
              </label>
              {chartPreviewUrl ? (
                <div className="relative rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] overflow-hidden bg-[#F8F9FD] dark:bg-[#131722]">
                  <img
                    src={chartPreviewUrl}
                    alt="Trade chart preview"
                    className="w-full h-48 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setChartPreviewUrl(null)}
                    className="absolute top-2.5 right-2.5 rounded-md bg-black/70 hover:bg-black text-white p-1.5 transition-colors"
                    title="Remove chart"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] hover:bg-[#F0F3FA] dark:hover:bg-[#1E222D] py-8 px-4 text-xs text-[#787B86] cursor-pointer transition-colors">
                  <ImagePlus className="h-6 w-6 text-[#787B86]" strokeWidth={1.5} />
                  <span className="font-medium text-[#131722] dark:text-[#D1D4DC]">
                    Attach chart image
                  </span>
                  <span className="text-[11px] text-[#787B86]">
                    PNG, JPG, or WebP · Saved locally
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const scaled = await downscaleImageToBase64(file, 900);
                        setChartPreviewUrl(scaled.previewUrl);
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Failed to load image.');
                      }
                    }}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="px-5 py-3.5 border-t border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] px-4 py-2 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#089981] hover:bg-[#07806b] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white transition-colors"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Trade
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
