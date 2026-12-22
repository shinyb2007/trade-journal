import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Loader2,
  Plus,
  Save,
  Star,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  EMOTION_PRESETS,
  MISTAKE_PRESETS,
  SETUP_TAG_PRESETS,
  STATUS_OPTIONS,
  formatCurrency,
  formatDate,
  formatPercent,
  formatPrice,
  formatRatio,
  getStatusBadgeClasses,
} from '../lib/format';
import type { Trade, TradeStatus } from '../types/trade';

interface TradeEditDrawerProps {
  trade: Trade | null;
  allTrades: Trade[];
  onClose: () => void;
  onUpdated: (updated: Trade) => void;
}

export function TradeEditDrawer({
  trade,
  allTrades,
  onClose,
  onUpdated,
}: TradeEditDrawerProps) {
  const [status, setStatus] = useState<TradeStatus>('unset');
  const [lossType, setLossType] = useState<'good_loss' | 'bad_loss' | null>(null);
  const [pnlInput, setPnlInput] = useState('');
  const [feeInput, setFeeInput] = useState('');
  const [holdMinutesInput, setHoldMinutesInput] = useState('');
  const [setupTag, setSetupTag] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [notes, setNotes] = useState('');
  const [mistakeTags, setMistakeTags] = useState<string[]>([]);
  const [mistakeNotes, setMistakeNotes] = useState('');
  const [whatWentWell, setWhatWentWell] = useState('');
  const [emotion, setEmotion] = useState<string | null>(null);
  const [executionStars, setExecutionStars] = useState<number | null>(null);
  const [twinsOpen, setTwinsOpen] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (trade) {
      setStatus(trade.status || 'unset');
      setLossType(
        trade.loss_type === 'good_loss' || trade.loss_type === 'bad_loss'
          ? trade.loss_type
          : null
      );
      setPnlInput(trade.pnl !== null && trade.pnl !== undefined ? String(trade.pnl) : '');
      setFeeInput(
        trade.fee_amount !== null && trade.fee_amount !== undefined
          ? String(trade.fee_amount)
          : ''
      );
      setHoldMinutesInput(
        trade.hold_minutes !== null && trade.hold_minutes !== undefined
          ? String(trade.hold_minutes)
          : ''
      );
      setSetupTag(trade.setup_tag ?? '');
      setTags(Array.isArray(trade.tags) ? trade.tags : []);
      setTagDraft('');
      setNotes(trade.notes ?? '');
      setMistakeTags(Array.isArray(trade.mistake_tags) ? trade.mistake_tags : []);
      setMistakeNotes(trade.mistake_notes ?? '');
      setWhatWentWell(trade.what_went_well ?? '');
      setEmotion(trade.emotion ?? null);
      setExecutionStars(trade.execution_stars ?? null);
      setTwinsOpen(false);
      setError(null);
    }
  }, [trade]);

  // Twin Trade Finder: up to 3 past trades sharing ticker and/or setup_tag
  const twinTrades = useMemo(() => {
    if (!trade) return [];
    const targetTicker = trade.ticker?.trim().toLowerCase() ?? '';
    const targetSetup = (setupTag || trade.setup_tag || '').trim().toLowerCase();
    if (!targetTicker && !targetSetup) return [];

    return allTrades
      .filter((other) => {
        if (other.id === trade.id) return false;
        const sameTicker =
          Boolean(targetTicker) && other.ticker?.trim().toLowerCase() === targetTicker;
        const sameSetup =
          Boolean(targetSetup) && other.setup_tag?.trim().toLowerCase() === targetSetup;
        return sameTicker || sameSetup;
      })
      .slice(0, 3);
  }, [trade, allTrades, setupTag]);

  if (!trade) return null;

  function addTag(raw: string) {
    const cleaned = raw.trim().replace(/^,+|,+$/g, '');
    if (!cleaned) return;
    if (!tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagDraft('');
  }

  function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagDraft);
    } else if (e.key === 'Backspace' && !tagDraft && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  }

  function toggleMistakeTag(tag: string) {
    setMistakeTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!trade) return;

    setError(null);
    let parsedPnl: number | null = null;
    const trimmedPnl = pnlInput.trim();
    if (trimmedPnl !== '') {
      const n = Number(trimmedPnl);
      if (!Number.isFinite(n)) {
        setError('PnL must be a valid number.');
        return;
      }
      parsedPnl = n;
    }

    let parsedFee: number | null = null;
    if (feeInput.trim() !== '') {
      const f = Number(feeInput.trim());
      if (!Number.isFinite(f) || f < 0) {
        setError('Fee must be a non-negative number.');
        return;
      }
      parsedFee = f;
    }

    let parsedHold: number | null = null;
    if (holdMinutesInput.trim() !== '') {
      const h = Number(holdMinutesInput.trim());
      if (!Number.isFinite(h) || h < 0) {
        setError('Hold time must be a non-negative number of minutes.');
        return;
      }
      parsedHold = Math.round(h);
    }

    const pendingTag = tagDraft.trim().replace(/^,+|,+$/g, '');
    const finalTags =
      pendingTag && !tags.includes(pendingTag) ? [...tags, pendingTag] : tags;

    setSaving(true);
    try {
      const { data, error: updateError } = await supabase
        .from('trades')
        .update({
          status,
          loss_type: status === 'loss' ? lossType : null,
          pnl: parsedPnl,
          fee_amount: parsedFee,
          hold_minutes: parsedHold,
          setup_tag: setupTag.trim() || null,
          tags: finalTags,
          notes: notes.trim(),
          mistake_tags: mistakeTags,
          mistake_notes: mistakeNotes.trim(),
          what_went_well: whatWentWell.trim(),
          emotion,
          execution_stars: executionStars,
        })
        .eq('id', trade.id)
        .select()
        .single();

      if (updateError) throw updateError;
      onUpdated(data as Trade);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update trade.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#131722]/45 dark:bg-black/60">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="relative z-10 w-full max-w-lg bg-white dark:bg-[#1E222D] border-l border-[#E0E3EB] dark:border-[#2A2E39] h-full flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <h2 id="drawer-title" className="text-base font-semibold text-[#131722] dark:text-[#D1D4DC] truncate">
              {trade.ticker || 'Trade Details'}
            </h2>
            {trade.timeframe && (
              <span className="rounded bg-[#F0F3FA] dark:bg-[#131722] border border-[#E0E3EB] dark:border-[#2A2E39] px-1.5 py-0.5 text-xs font-medium text-[#787B86]">
                {trade.timeframe}
              </span>
            )}
            <span
              className={`rounded border px-2 py-0.5 text-[11px] font-medium capitalize ${getStatusBadgeClasses(
                status
              )}`}
            >
              {status}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {trade.needs_review && (
              <div className="rounded-md border border-[#F59E0B]/30 bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-3.5 py-2.5 text-xs text-[#92400E] dark:text-[#FBBF24] flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Flagged for Review</p>
                  {trade.review_reasons && trade.review_reasons.length > 0 && (
                    <ul className="mt-1 list-disc list-inside space-y-0.5">
                      {trade.review_reasons.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* Read-only extracted setup snapshot */}
            <div>
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#787B86] mb-2">
                Extracted Levels
              </h3>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <InfoCell label="Direction" value={trade.direction ?? '—'} capitalize />
                <InfoCell label="Entry" value={formatPrice(trade.entry)} />
                <InfoCell label="Stop Loss" value={formatPrice(trade.stop_loss)} />
                <InfoCell label="Take Profit" value={formatPrice(trade.take_profit)} />
                <InfoCell label="R:R" value={formatRatio(trade.risk_reward)} />
                <InfoCell label="Move %" value={formatPercent(trade.move_pct)} />
                <InfoCell
                  label="Visible Date"
                  value={trade.visible_date || formatDate(trade.created_at)}
                />
                <InfoCell label="Logged" value={formatDate(trade.created_at)} />
              </div>
            </div>

            {/* Twin Trade Finder (Collapsible) */}
            <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722]">
              <button
                type="button"
                onClick={() => setTwinsOpen((v) => !v)}
                className="w-full px-3 py-2 flex items-center justify-between text-xs font-medium text-[#131722] dark:text-[#D1D4DC]"
              >
                <span className="flex items-center gap-1.5">
                  {twinsOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-[#787B86]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-[#787B86]" />
                  )}
                  <span>Twin Trade Finder</span>
                </span>
                <span className="text-[11px] text-[#787B86] tabular-nums">
                  {twinTrades.length} match{twinTrades.length === 1 ? '' : 'es'}
                </span>
              </button>

              {twinsOpen && (
                <div className="px-3 pb-2.5 pt-1 border-t border-[#E0E3EB] dark:border-[#2A2E39] space-y-2">
                  {twinTrades.length === 0 ? (
                    <p className="text-[11px] text-[#787B86] py-1">
                      No past trades with the same ticker or setup tag yet.
                    </p>
                  ) : (
                    twinTrades.map((twin) => {
                      const twinNote =
                        twin.what_went_well || twin.mistake_notes || twin.notes || '';
                      return (
                        <div
                          key={twin.id}
                          className="rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] px-2.5 py-2 text-[11px] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#131722] dark:text-[#D1D4DC]">
                              {twin.ticker || 'TRADE'}
                              {twin.setup_tag ? ` · ${twin.setup_tag}` : ''}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] capitalize ${getStatusBadgeClasses(
                                  twin.status
                                )}`}
                              >
                                {twin.status}
                              </span>
                              <span
                                className={`font-semibold tabular-nums ${
                                  twin.pnl !== null && twin.pnl > 0
                                    ? 'text-[#089981] dark:text-[#26A69A]'
                                    : twin.pnl !== null && twin.pnl < 0
                                      ? 'text-[#F23645]'
                                      : 'text-[#787B86]'
                                }`}
                              >
                                {formatCurrency(twin.pnl)}
                              </span>
                            </div>
                          </div>
                          {twinNote && (
                            <p className="text-[#787B86] line-clamp-2">{twinNote}</p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <hr className="border-[#E0E3EB] dark:border-[#2A2E39]" />

            {/* Outcome, Loss Type, PnL, Fee, Hold Time */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-2">
                  Outcome Status
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setStatus(opt.value);
                        if (opt.value !== 'loss') setLossType(null);
                      }}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                        status === opt.value
                          ? 'border-[#089981] bg-[#089981] text-white dark:border-[#26A69A] dark:bg-[#26A69A]'
                          : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {status === 'loss' && (
                <div>
                  <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5">
                    Loss Classification
                  </label>
                  <div className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setLossType(lossType === 'good_loss' ? null : 'good_loss')
                      }
                      className={`rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
                        lossType === 'good_loss'
                          ? 'border-[#089981] bg-[#E6F5F2] text-[#089981] dark:border-[#26A69A] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                          : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
                      }`}
                    >
                      Good Loss
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLossType(lossType === 'bad_loss' ? null : 'bad_loss')
                      }
                      className={`rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
                        lossType === 'bad_loss'
                          ? 'border-[#F23645]/40 bg-[#FDECEF] text-[#F23645] dark:bg-[#F23645]/15'
                          : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
                      }`}
                    >
                      Bad Loss
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="trade-pnl" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                    PnL ($)
                  </label>
                  <input
                    id="trade-pnl"
                    type="number"
                    step="any"
                    value={pnlInput}
                    onChange={(e) => setPnlInput(e.target.value)}
                    placeholder="245.50"
                    className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-xs tabular-nums text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="trade-fee" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                    Fee ($)
                  </label>
                  <input
                    id="trade-fee"
                    type="number"
                    step="any"
                    min="0"
                    value={feeInput}
                    onChange={(e) => setFeeInput(e.target.value)}
                    placeholder="4.50"
                    className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-xs tabular-nums text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="trade-hold" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                    Hold (min)
                  </label>
                  <input
                    id="trade-hold"
                    type="number"
                    min="0"
                    value={holdMinutesInput}
                    onChange={(e) => setHoldMinutesInput(e.target.value)}
                    placeholder="45"
                    className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-xs tabular-nums text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Execution Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((stars) => {
                    const filled = executionStars !== null && stars <= executionStars;
                    return (
                      <button
                        key={stars}
                        type="button"
                        onClick={() =>
                          setExecutionStars(executionStars === stars ? null : stars)
                        }
                        aria-label={`${stars} star execution`}
                        className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] p-2 hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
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

              <div>
                <label htmlFor="drawer-setup-tag" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5">
                  Setup Tag
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {SETUP_TAG_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSetupTag(setupTag === preset ? '' : preset)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                        setupTag === preset
                          ? 'border-[#2962FF] bg-[#E3ECFF] text-[#2962FF] dark:bg-[#2962FF]/20 dark:text-[#5B8DEF]'
                          : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  id="drawer-setup-tag"
                  type="text"
                  value={setupTag}
                  onChange={(e) => setSetupTag(e.target.value)}
                  placeholder="Primary setup (e.g. VWAP Reclaim)"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="trade-tags" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  Additional Tags
                </label>
                <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] p-2 flex flex-wrap items-center gap-1.5 focus-within:border-[#089981]">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded bg-[#F0F3FA] dark:bg-[#2A2E39] border border-[#E0E3EB] dark:border-[#2A2E39] px-2 py-0.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC]"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                        className="text-[#787B86] hover:text-[#F23645]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    id="trade-tags"
                    type="text"
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    placeholder="Add tag & press Enter..."
                    className="flex-1 min-w-[140px] bg-transparent px-1 py-0.5 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:outline-none"
                  />
                  {tagDraft.trim() && (
                    <button
                      type="button"
                      onClick={() => addTag(tagDraft)}
                      className="inline-flex items-center gap-1 rounded bg-[#E6F5F2] dark:bg-[#26A69A]/15 text-[#089981] dark:text-[#26A69A] px-2 py-0.5 text-xs font-medium"
                    >
                      <Plus className="h-3 w-3" />
                      Add
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="trade-notes" className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1">
                  General Notes
                </label>
                <textarea
                  id="trade-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Market context, higher timeframe bias, catalysts..."
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-sm text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none resize-y"
                />
              </div>
            </div>

            <hr className="border-[#E0E3EB] dark:border-[#2A2E39]" />

            {/* Trading Psychology */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-2">
                  Emotion
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {EMOTION_PRESETS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEmotion(emotion === em ? null : em)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                        emotion === em
                          ? 'border-[#089981] bg-[#E6F5F2] text-[#089981] dark:border-[#26A69A] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                          : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-[#131722] dark:text-[#D1D4DC]">
                    Mistakes
                  </label>
                  {mistakeTags.length > 0 && (
                    <span className="text-[11px] font-medium text-[#F23645] tabular-nums">
                      {mistakeTags.length} selected
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MISTAKE_PRESETS.map((tag) => {
                    const active = mistakeTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleMistakeTag(tag)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#F23645]/40 bg-[#FDECEF] dark:bg-[#F23645]/15 text-[#F23645]'
                            : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="trade-mistake-notes"
                  className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1"
                >
                  Mistake Notes
                </label>
                <textarea
                  id="trade-mistake-notes"
                  rows={2}
                  value={mistakeNotes}
                  onChange={(e) => setMistakeNotes(e.target.value)}
                  placeholder="What triggered the mistake? How to avoid it next time..."
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-sm text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#F23645] focus:outline-none resize-y"
                />
              </div>

              <div>
                <label
                  htmlFor="trade-went-well"
                  className="block text-xs font-medium text-[#089981] dark:text-[#26A69A] mb-1"
                >
                  What Went Well
                </label>
                <textarea
                  id="trade-went-well"
                  rows={2}
                  value={whatWentWell}
                  onChange={(e) => setWhatWentWell(e.target.value)}
                  placeholder="Waited for confirmation, respected stop loss, scaled cleanly..."
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-sm text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none resize-y"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-md border border-[#F23645]/30 bg-[#FDECEF] dark:bg-[#F23645]/10 px-3 py-2 text-xs text-[#F23645]">
                {error}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-5 py-3.5 border-t border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] hover:bg-[#F0F3FA] dark:hover:bg-[#2A2E39] px-4 py-1.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#2962FF] hover:bg-[#1E53E5] disabled:opacity-60 px-4 py-1.5 text-xs font-semibold text-white transition-colors"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save Changes
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

function InfoCell({
  label,
  value,
  capitalize = false,
}: {
  label: string;
  value: string;
  capitalize?: boolean;
}) {
  return (
    <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-2.5 py-2">
      <div className="text-[10px] font-medium uppercase tracking-wider text-[#787B86]">{label}</div>
      <div
        className={`mt-0.5 text-xs font-semibold text-[#131722] dark:text-[#D1D4DC] tabular-nums truncate ${
          capitalize ? 'capitalize' : ''
        }`}
      >
        {value}
      </div>
    </div>
  );
}
