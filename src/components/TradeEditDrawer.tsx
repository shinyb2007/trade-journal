import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Loader2,
  Newspaper,
  Plus,
  Save,
  Share2,
  Star,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getStoredTimeMachineNote, setStoredTimeMachineNote } from '../lib/storage';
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
import type { NewsItem, Trade, TradeStatus } from '../types/trade';

interface TradeEditDrawerProps {
  trade: Trade | null;
  allTrades: Trade[];
  newsItems: NewsItem[];
  onClose: () => void;
  onUpdated: (updated: Trade) => void;
}

const REVIEW_REASON_LABELS: Record<string, string> = {
  ticker_missing: 'Ticker symbol is missing',
  timeframe_invalid: 'Timeframe could not be detected',
  timeframe_missing: 'Timeframe is missing',
  date_missing: 'Trade date is missing',
  entry_missing: 'Entry price is missing',
  stop_loss_missing: 'Stop loss is missing',
  take_profit_missing: 'Take profit is missing',
};

function formatReviewReason(reason: string): string {
  if (REVIEW_REASON_LABELS[reason]) return REVIEW_REASON_LABELS[reason];
  const cleaned = reason.replace(/_/g, ' ').trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function TradeEditDrawer({
  trade,
  allTrades,
  newsItems,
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
  const [editTicker, setEditTicker] = useState('');
  const [editTimeframe, setEditTimeframe] = useState('');
  const [editDirection, setEditDirection] = useState<'long' | 'short'>('long');
  const [editEntry, setEditEntry] = useState('');
  const [editStopLoss, setEditStopLoss] = useState('');
  const [editTakeProfit, setEditTakeProfit] = useState('');
  const [editVisibleDate, setEditVisibleDate] = useState('');
  const [futureNote, setFutureNote] = useState('');
  const [twinsOpen, setTwinsOpen] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);

  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);
  const [sliderPct, setSliderPct] = useState(50);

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
      setEditTicker(trade.ticker ?? '');
      setEditTimeframe(trade.timeframe ?? '');
      setEditDirection(trade.direction?.toLowerCase() === 'short' ? 'short' : 'long');
      setEditEntry(trade.entry != null ? String(trade.entry) : '');
      setEditStopLoss(trade.stop_loss != null ? String(trade.stop_loss) : '');
      setEditTakeProfit(trade.take_profit != null ? String(trade.take_profit) : '');
      setEditVisibleDate(trade.visible_date ?? '');
      setFutureNote(getStoredTimeMachineNote());
      setTwinsOpen(false);
      setNewsOpen(false);
      setSliderPct(50);
      setError(null);
    }
  }, [trade]);

  useEffect(() => {
    let active = true;
    setBeforeUrl(null);
    setAfterUrl(null);

    async function loadUrls() {
      if (!trade) return;
      if (trade.image_path) {
        const { data } = await supabase.storage
          .from('screenshots')
          .createSignedUrl(trade.image_path, 3600);
        if (active && data?.signedUrl) setBeforeUrl(data.signedUrl);
      }
      if (trade.exit_image_path) {
        const { data } = await supabase.storage
          .from('screenshots')
          .createSignedUrl(trade.exit_image_path, 3600);
        if (active && data?.signedUrl) setAfterUrl(data.signedUrl);
      }
    }

    void loadUrls();
    return () => {
      active = false;
    };
  }, [trade]);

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

  const matchingEntryNews = useMemo(() => {
    if (!trade) return [];
    const tk = trade.ticker?.trim().toUpperCase();
    if (!tk) return [];
    const entryMs = new Date(trade.visible_date || trade.created_at).getTime();
    const twoHoursMs = 2 * 60 * 60 * 1000;

    return newsItems
      .filter((item) => {
        const text = `${item.title} ${item.summary}`.toUpperCase();
        return item.tickers.includes(tk) || text.includes(tk);
      })
      .map((item) => {
        const pubMs = new Date(item.published_at).getTime();
        const nearEntry =
          Number.isFinite(entryMs) &&
          Number.isFinite(pubMs) &&
          Math.abs(pubMs - entryMs) <= twoHoursMs;
        return { ...item, nearEntry };
      })
      .slice(0, 4);
  }, [trade, newsItems]);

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

  function handleAttachLocalExit(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAfterUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleExportTradeCard() {
    if (!trade) return;
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#F0F3FA';
    ctx.fillRect(0, 0, 960, 540);

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E0E3EB';
    ctx.lineWidth = 2;
    ctx.fillRect(36, 36, 888, 468);
    ctx.strokeRect(36, 36, 888, 468);

    ctx.fillStyle = '#131722';
    ctx.font = 'bold 34px Inter, sans-serif';
    ctx.fillText(`${trade.ticker || 'TRADE'} ${trade.timeframe ? `· ${trade.timeframe}` : ''}`, 72, 102);

    const dir = (trade.direction || '').toUpperCase();
    ctx.fillStyle = dir === 'LONG' ? '#089981' : dir === 'SHORT' ? '#F23645' : '#787B86';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText(dir || 'SETUP', 72, 138);

    const pnlStr = formatCurrency(trade.pnl);
    ctx.fillStyle =
      trade.pnl !== null && trade.pnl > 0
        ? '#089981'
        : trade.pnl !== null && trade.pnl < 0
          ? '#F23645'
          : '#131722';
    ctx.font = 'bold 36px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(pnlStr, 888, 106);

    ctx.fillStyle = '#787B86';
    ctx.font = '600 18px Inter, sans-serif';
    ctx.fillText((status || 'unset').toUpperCase(), 888, 138);
    ctx.textAlign = 'left';

    ctx.strokeStyle = '#E0E3EB';
    ctx.beginPath();
    ctx.moveTo(72, 168);
    ctx.lineTo(888, 168);
    ctx.stroke();

    const metrics = [
      ['ENTRY', formatPrice(trade.entry)],
      ['STOP LOSS', formatPrice(trade.stop_loss)],
      ['TAKE PROFIT', formatPrice(trade.take_profit)],
      ['R:R', formatRatio(trade.risk_reward)],
    ];
    metrics.forEach(([label, val], idx) => {
      const x = 72 + idx * 204;
      ctx.fillStyle = '#787B86';
      ctx.font = '600 14px Inter, sans-serif';
      ctx.fillText(label, x, 212);
      ctx.fillStyle = '#131722';
      ctx.font = 'bold 26px Inter, sans-serif';
      ctx.fillText(val, x, 248);
    });

    const reflectionText =
      whatWentWell.trim() || mistakeNotes.trim() || notes.trim() || 'Trade Journal execution log';
    ctx.fillStyle = '#787B86';
    ctx.font = '600 14px Inter, sans-serif';
    ctx.fillText('REFLECTION', 72, 315);

    ctx.fillStyle = '#131722';
    ctx.font = '500 20px Inter, sans-serif';
    const maxChars = 72;
    const line1 = reflectionText.slice(0, maxChars);
    const line2 = reflectionText.slice(maxChars, maxChars * 2);
    ctx.fillText(line1, 72, 350);
    if (line2) ctx.fillText(line2 + (reflectionText.length > maxChars * 2 ? '…' : ''), 72, 382);

    ctx.fillStyle = '#787B86';
    ctx.font = '500 15px Inter, sans-serif';
    ctx.fillText(
      `Trade Journal · ${trade.visible_date || formatDate(trade.created_at)}`,
      72,
      468
    );

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `trade-card-${(trade.ticker || 'trade').toLowerCase()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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
          ticker: editTicker.trim().toUpperCase() || null,
          timeframe: editTimeframe.trim() || null,
          direction: editDirection,
          entry: editEntry.trim() ? Number(editEntry) : null,
          stop_loss: editStopLoss.trim() ? Number(editStopLoss) : null,
          take_profit: editTakeProfit.trim() ? Number(editTakeProfit) : null,
          visible_date: editVisibleDate.trim() || null,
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
      if (futureNote.trim()) {
        setStoredTimeMachineNote(futureNote);
      }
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
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportTradeCard}
              title="Export Shareable Trade Card PNG"
              className="inline-flex items-center gap-1 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-2.5 py-1 text-[11px] font-medium text-[#131722] dark:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
            >
              <Share2 className="h-3 w-3 text-[#089981] dark:text-[#26A69A]" />
              <span>Export Card</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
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
                        <li key={i}>{formatReviewReason(r)}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* Editable extracted setup details */}
            <div>
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#787B86] mb-2">
                Trade Levels &amp; Info
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-wider text-[#787B86] mb-1">
                    Ticker
                  </label>
                  <input
                    type="text"
                    value={editTicker}
                    onChange={(e) => setEditTicker(e.target.value.toUpperCase())}
                    placeholder="e.g. BTCUSDT"
                    className={`w-full rounded-md border px-2.5 py-1.5 text-xs font-semibold text-[#131722] dark:text-[#D1D4DC] focus:border-[#2962FF] focus:outline-none ${
                      trade.needs_review && !editTicker.trim()
                        ? 'border-[#F59E0B]/70 bg-[#FEF3C7]/20 dark:bg-[#F59E0B]/10'
                        : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722]'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-wider text-[#787B86] mb-1">
                    Timeframe
                  </label>
                  <input
                    type="text"
                    value={editTimeframe}
                    onChange={(e) => setEditTimeframe(e.target.value)}
                    placeholder="e.g. 15m, 1H"
                    className={`w-full rounded-md border px-2.5 py-1.5 text-xs font-semibold text-[#131722] dark:text-[#D1D4DC] focus:border-[#2962FF] focus:outline-none ${
                      trade.needs_review && !editTimeframe.trim()
                        ? 'border-[#F59E0B]/70 bg-[#FEF3C7]/20 dark:bg-[#F59E0B]/10'
                        : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722]'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-wider text-[#787B86] mb-1">
                    Direction
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditDirection((prev) => (prev === 'long' ? 'short' : 'long'))
                    }
                    className={`w-full rounded-md border px-2.5 py-1.5 text-xs font-semibold uppercase text-left transition-colors ${
                      editDirection === 'long'
                        ? 'border-[#089981]/40 bg-[#E6F5F2] text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                        : 'border-[#F23645]/40 bg-[#FDECEF] text-[#F23645] dark:bg-[#F23645]/15 dark:text-[#F23645]'
                    }`}
                  >
                    {editDirection}
                  </button>
                </div>

                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-wider text-[#787B86] mb-1">
                    Entry
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={editEntry}
                    onChange={(e) => setEditEntry(e.target.value)}
                    placeholder="—"
                    className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-2.5 py-1.5 text-xs font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC] focus:border-[#2962FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-wider text-[#787B86] mb-1">
                    Stop Loss
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={editStopLoss}
                    onChange={(e) => setEditStopLoss(e.target.value)}
                    placeholder="—"
                    className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-2.5 py-1.5 text-xs font-semibold tabular-nums text-[#F23645] focus:border-[#2962FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-wider text-[#787B86] mb-1">
                    Take Profit
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={editTakeProfit}
                    onChange={(e) => setEditTakeProfit(e.target.value)}
                    placeholder="—"
                    className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-2.5 py-1.5 text-xs font-semibold tabular-nums text-[#089981] dark:text-[#26A69A] focus:border-[#2962FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium uppercase tracking-wider text-[#787B86] mb-1">
                    Visible Date
                  </label>
                  <input
                    type="text"
                    value={editVisibleDate}
                    onChange={(e) => setEditVisibleDate(e.target.value)}
                    placeholder="DD/MM/YYYY"
                    className={`w-full rounded-md border px-2.5 py-1.5 text-xs font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC] focus:border-[#2962FF] focus:outline-none ${
                      trade.needs_review && !editVisibleDate.trim()
                        ? 'border-[#F59E0B]/70 bg-[#FEF3C7]/20 dark:bg-[#F59E0B]/10'
                        : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722]'
                    }`}
                  />
                </div>

                <InfoCell label="R:R" value={formatRatio(trade.risk_reward)} />
                <InfoCell label="Move %" value={formatPercent(trade.move_pct)} />
              </div>
            </div>

            {/* Before / After Screenshot Comparison Slider */}
            {(beforeUrl || afterUrl) && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#787B86]">
                    Chart Before / After
                  </h3>
                  {beforeUrl && !afterUrl && (
                    <label className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-medium text-[#2962FF] hover:underline">
                      <ImagePlus className="h-3 w-3" />
                      <span>Attach Exit Preview</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleAttachLocalExit(f);
                        }}
                      />
                    </label>
                  )}
                </div>

                {beforeUrl && afterUrl ? (
                  <div className="space-y-1.5">
                    <div className="relative h-44 w-full overflow-hidden rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722]">
                      <img
                        src={beforeUrl}
                        alt="Entry chart"
                        className="absolute inset-0 h-full w-full object-contain"
                      />
                      <div
                        className="absolute inset-0 overflow-hidden"
                        style={{ clipPath: `inset(0 0 0 ${sliderPct}%)` }}
                      >
                        <img
                          src={afterUrl}
                          alt="Exit chart"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div
                        className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#2962FF]"
                        style={{ left: `${sliderPct}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-[#787B86]">
                      <span>Before</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={sliderPct}
                        onChange={(e) => setSliderPct(Number(e.target.value))}
                        className="flex-1 accent-[#2962FF]"
                      />
                      <span>After</span>
                    </div>
                  </div>
                ) : (
                  <img
                    src={beforeUrl || afterUrl || ''}
                    alt="Trade chart"
                    className="max-h-44 w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] object-contain bg-[#F8F9FD] dark:bg-[#131722]"
                  />
                )}
              </div>
            )}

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

            {/* Post-Mortem News Link */}
            <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722]">
              <button
                type="button"
                onClick={() => setNewsOpen((v) => !v)}
                className="w-full px-3 py-2 flex items-center justify-between text-xs font-medium text-[#131722] dark:text-[#D1D4DC]"
              >
                <span className="flex items-center gap-1.5">
                  <Newspaper className="h-3.5 w-3.5 text-[#2962FF]" />
                  <span>Check News Around Entry</span>
                </span>
                <span className="text-[11px] text-[#787B86] tabular-nums">
                  {matchingEntryNews.length} cached
                </span>
              </button>

              {newsOpen && (
                <div className="px-3 pb-2.5 pt-1.5 border-t border-[#E0E3EB] dark:border-[#2A2E39] space-y-2 text-[11px]">
                  {matchingEntryNews.length === 0 ? (
                    <p className="text-[#787B86]">
                      No cached headlines mention {trade.ticker || 'this ticker'} in the current feed.
                    </p>
                  ) : (
                    matchingEntryNews.map((item) => (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] px-2.5 py-2 hover:border-[#2962FF]/50 transition-colors space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] text-[#787B86]">
                          <span>{item.source}</span>
                          {item.nearEntry && (
                            <span className="rounded bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-1.5 py-0.5 font-semibold text-[#B45309] dark:text-[#FBBF24]">
                              ±2h of Entry
                            </span>
                          )}
                        </div>
                        <p className="font-medium text-[#131722] dark:text-[#D1D4DC] line-clamp-2">
                          {item.title}
                        </p>
                      </a>
                    ))
                  )}

                  {trade.ticker && (
                    <a
                      href={`https://news.google.com/search?q=${encodeURIComponent(
                        `${trade.ticker} ${trade.visible_date || formatDate(trade.created_at)}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#2962FF] hover:underline"
                    >
                      <span>
                        Search {trade.ticker} news on {trade.visible_date || formatDate(trade.created_at)}
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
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

            {/* Post-Mortem News Link */}
            <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722]">
              <button
                type="button"
                onClick={() => setNewsOpen((v) => !v)}
                className="w-full px-3 py-2 flex items-center justify-between text-xs font-medium text-[#131722] dark:text-[#D1D4DC]"
              >
                <span className="flex items-center gap-1.5">
                  <Newspaper className="h-3.5 w-3.5 text-[#2962FF]" />
                  <span>Check News Around Entry</span>
                </span>
                <span className="text-[11px] text-[#787B86] tabular-nums">
                  {matchingEntryNews.length} cached
                </span>
              </button>

              {newsOpen && (
                <div className="px-3 pb-2.5 pt-1.5 border-t border-[#E0E3EB] dark:border-[#2A2E39] space-y-2 text-[11px]">
                  {matchingEntryNews.length === 0 ? (
                    <p className="text-[#787B86]">
                      No cached headlines mention {trade.ticker || 'this ticker'} in the current feed.
                    </p>
                  ) : (
                    matchingEntryNews.map((item) => (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] px-2.5 py-2 hover:border-[#2962FF]/50 transition-colors space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] text-[#787B86]">
                          <span>{item.source}</span>
                          {item.nearEntry && (
                            <span className="rounded bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-1.5 py-0.5 font-semibold text-[#B45309] dark:text-[#FBBF24]">
                              ±2h of Entry
                            </span>
                          )}
                        </div>
                        <p className="font-medium text-[#131722] dark:text-[#D1D4DC] line-clamp-2">
                          {item.title}
                        </p>
                      </a>
                    ))
                  )}

                  {trade.ticker && (
                    <a
                      href={`https://news.google.com/search?q=${encodeURIComponent(
                        `${trade.ticker} ${trade.visible_date || formatDate(trade.created_at)}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#2962FF] hover:underline"
                    >
                      <span>
                        Search {trade.ticker} news on {trade.visible_date || formatDate(trade.created_at)}
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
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

              <div>
                <label
                  htmlFor="drawer-future-note"
                  className="block text-xs font-medium text-[#787B86] mb-1"
                >
                  Note to Future Me (before next trade)
                </label>
                <input
                  id="drawer-future-note"
                  type="text"
                  value={futureNote}
                  onChange={(e) => setFutureNote(e.target.value)}
                  placeholder="e.g. Do not chase extended candles"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#2962FF] focus:outline-none"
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
