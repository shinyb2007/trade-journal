import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  FileImage,
  ImagePlus,
  Loader2,
  RefreshCw,
  Star,
  X,
} from 'lucide-react';
import { computeFileSha256, downscaleImageToBase64, isAcceptedImageFile } from '../lib/image';
import {
  getDailyAiUploadCount,
  getStoredGeminiKey,
  getStoredTimeMachineNote,
  incrementDailyAiUploadCount,
  setLocalChartImage,
  setStoredTimeMachineNote,
  type PersonaId,
} from '../lib/storage';
import { toLocalDayKey } from '../lib/analytics';
import { SUPABASE_URL, isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  EMOTION_PRESETS,
  MISTAKE_PRESETS,
  SETUP_TAG_PRESETS,
  formatPercent,
  formatRatio,
  normalizeAnalyzeResponse,
} from '../lib/format';
import type { NormalizedAnalyzeResult, Trade, TradeStatus } from '../types/trade';

interface UploadScreenshotModalProps {
  isOpen: boolean;
  accessToken: string;
  persona: PersonaId;
  todayBias?: string | null;
  recentTrades: Trade[];
  onClose: () => void;
  onSuccess: () => void;
  onSavedLoss?: () => void;
}

const PRE_SAVE_OUTCOMES: { value: Exclude<TradeStatus, 'unset'>; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'win', label: 'Win' },
  { value: 'loss', label: 'Loss' },
  { value: 'breakeven', label: 'Breakeven' },
];

const REVIEW_REASON_LABELS: Record<string, string> = {
  no_tool: 'No position tool detected on chart',
  ticker_missing: 'Ticker missing',
  timeframe_invalid: 'Timeframe unclear',
  timeframe_missing: 'Timeframe missing',
  date_missing: 'Date missing',
  price_missing: 'Price levels missing',
  entry_missing: 'Entry missing',
  stop_loss_missing: 'Stop loss missing',
  take_profit_missing: 'Take profit missing',
};

function formatReviewReason(reason: string): string {
  if (REVIEW_REASON_LABELS[reason]) return REVIEW_REASON_LABELS[reason];
  const cleaned = reason.replace(/_/g, ' ').trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function UploadScreenshotModal({
  isOpen,
  accessToken,
  persona: _persona,
  todayBias,
  recentTrades,
  onClose,
  onSuccess,
  onSavedLoss,
}: UploadScreenshotModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [processingFile, setProcessingFile] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [savingTagging, setSavingTagging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [imageHash, setImageHash] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{
    original: string;
    scaled: string;
  } | null>(null);

  const [result, setResult] = useState<NormalizedAnalyzeResult | null>(null);

  // Pre-Save Review & Tag state
  const [outcome, setOutcome] = useState<Exclude<TradeStatus, 'unset'>>('open');
  const [lossType, setLossType] = useState<'good_loss' | 'bad_loss' | null>(null);
  const [pnlInput, setPnlInput] = useState('');
  const [feeInput, setFeeInput] = useState('');
  const [holdMinutesInput, setHoldMinutesInput] = useState('');
  const [setupTag, setSetupTag] = useState('');
  const [mistakeTags, setMistakeTags] = useState<string[]>([]);
  const [emotion, setEmotion] = useState<string | null>(null);
  const [executionStars, setExecutionStars] = useState<number | null>(null);
  const [quickNote, setQuickNote] = useState('');
  const [futureNote, setFutureNote] = useState('');

  // Editable AI-extracted fields
  const [editTicker, setEditTicker] = useState('');
  const [editDirection, setEditDirection] = useState<'long' | 'short'>('long');
  const [editEntry, setEditEntry] = useState('');
  const [editStop, setEditStop] = useState('');
  const [editTarget, setEditTarget] = useState('');
  const [editDate, setEditDate] = useState('');
  const [existingTimeMachineNote, setExistingTimeMachineNote] = useState(() =>
    getStoredTimeMachineNote()
  );
  const [tiltCountdown, setTiltCountdown] = useState(0);

  const resetState = useCallback(() => {
    setIsDragging(false);
    setProcessingFile(false);
    setAnalyzing(false);
    setSavingTagging(false);
    setError(null);
    setFileName(null);
    setImageHash(null);
    setImageBase64(null);
    setMimeType(null);
    setPreviewUrl(null);
    setDimensions(null);
    setResult(null);
    setOutcome('open');
    setLossType(null);
    setPnlInput('');
    setFeeInput('');
    setHoldMinutesInput('');
    setSetupTag('');
    setMistakeTags([]);
    setEmotion(null);
    setExecutionStars(null);
    setQuickNote('');
    setFutureNote('');
    setExistingTimeMachineNote(getStoredTimeMachineNote());
    setTiltCountdown(0);
  }, []);

  // 3-Second Anti-Tilt Speed Bump if >= 3 trades were logged in the last 15 minutes
  useEffect(() => {
    if (!result) return;
    const fifteenMinAgo = Date.now() - 15 * 60 * 1000;
    const recentCount = recentTrades.filter((t) => {
      const ms = new Date(t.created_at).getTime();
      return Number.isFinite(ms) && ms >= fifteenMinAgo;
    }).length;

    if (recentCount < 3) {
      setTiltCountdown(0);
      return;
    }

    setTiltCountdown(3);
    const id = window.setInterval(() => {
      setTiltCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [result, recentTrades]);

  useEffect(() => {
    if (!isOpen) {
      resetState();
    }
  }, [isOpen, resetState]);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    setResult(null);

    if (!isAcceptedImageFile(file)) {
      setError('Unsupported file format. Please upload a JPG, PNG, or WebP image.');
      return;
    }

    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      setError('Image must be between 1 byte and 10 MB.');
      return;
    }

    setProcessingFile(true);
    try {
      const [hash, scaled] = await Promise.all([
        computeFileSha256(file),
        downscaleImageToBase64(file, 1024),
      ]);

      setFileName(file.name);
      setImageHash(hash);
      setImageBase64(scaled.base64);
      setMimeType(scaled.mimeType);
      setPreviewUrl(scaled.previewUrl);
      setDimensions({
        original: `${scaled.originalWidth}×${scaled.originalHeight}`,
        scaled: `${scaled.width}×${scaled.height}`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setProcessingFile(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || result) return;
    function onPaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            void handleFile(file);
            break;
          }
        }
      }
    }
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [isOpen, result, handleFile]);

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  }

  const hasCustomKey = Boolean(getStoredGeminiKey());
  const todayKey = toLocalDayKey(new Date());
  const todayDbScreenshots = recentTrades.filter((t) => {
    if (!t.image_hash && !t.image_path) return false;
    return toLocalDayKey(new Date(t.created_at)) === todayKey;
  }).length;
  const usedToday = Math.max(getDailyAiUploadCount(todayKey), todayDbScreenshots);
  const DAILY_FREE_LIMIT = 2;
  const limitReached = !hasCustomKey && usedToday >= DAILY_FREE_LIMIT;

  async function handleAnalyze() {
    if (!imageBase64 || !mimeType || !imageHash) return;
    if (limitReached) {
      setError(
        'Daily limit reached (2/2 free AI screenshots today). Add your own Gemini API key in Settings to upload more.'
      );
      return;
    }
    if (!isSupabaseConfigured || !SUPABASE_URL) {
      setError('Supabase URL is not configured in .env.local.');
      return;
    }

    setAnalyzing(true);
    setError(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      };

      const customGeminiKey = getStoredGeminiKey();
      if (customGeminiKey) {
        headers['x-gemini-key'] = customGeminiKey;
      }

      const endpoint = `${SUPABASE_URL.replace(/\/+$/, '')}/functions/v1/analyze-trade`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          image_base64: imageBase64,
          mime_type: mimeType,
          image_hash: imageHash,
        }),
      });

      const text = await response.text();
      let json: unknown = {};
      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        json = { message: text };
      }

      if (!response.ok) {
        const errObj = json as Record<string, unknown>;
        const msg =
          (typeof errObj.error === 'string' && errObj.error) ||
          (typeof errObj.message === 'string' && errObj.message) ||
          `Request failed with status ${response.status}`;
        throw new Error(msg);
      }

      const normalized = normalizeAnalyzeResponse(json);
      setResult(normalized);
      if (!hasCustomKey) {
        incrementDailyAiUploadCount(todayKey);
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze screenshot.');
    } finally {
      setAnalyzing(false);
    }
  }

  function toggleMistake(tag: string) {
    setMistakeTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function handleSaveReviewAndTag() {
    if (!result) return;
    setError(null);

    const isClosed = outcome === 'win' || outcome === 'loss' || outcome === 'breakeven';
    let parsedPnl: number | null = null;
    if (isClosed && pnlInput.trim() !== '') {
      const n = Number(pnlInput.trim());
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

    setSavingTagging(true);
    try {
      let targetTradeId = result.tradeId;
      if (!targetTradeId && imageHash) {
        const { data: latestRow, error: lookupError } = await supabase
          .from('trades')
          .select('id')
          .eq('image_hash', imageHash)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (lookupError) throw lookupError;
        targetTradeId = latestRow?.id ?? null;
      }

      if (!targetTradeId) {
        throw new Error('Could not locate the newly created trade row to update.');
      }

      if (previewUrl) {
        setLocalChartImage(targetTradeId, previewUrl);
      }

      const trimmedNote = quickNote.trim();
      const isPositiveNote = outcome === 'win' || outcome === 'open';

      const rawDate = editDate.trim();
      const ddmmyyyy = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(rawDate);
      const normalizedDate = ddmmyyyy
        ? `${ddmmyyyy[3]}-${ddmmyyyy[2].padStart(2, '0')}-${ddmmyyyy[1].padStart(2, '0')}`
        : rawDate || null;

      const baseUpdate = {
        status: outcome,
        loss_type: outcome === 'loss' ? lossType : null,
        pnl: parsedPnl,
        fee_amount: parsedFee,
        hold_minutes: parsedHold,
        setup_tag: setupTag.trim() || null,
        mistake_tags: mistakeTags,
        emotion,
        execution_stars: executionStars,
        what_went_well: isPositiveNote ? trimmedNote : '',
        mistake_notes: !isPositiveNote ? trimmedNote : '',
      };

      let { error: updateError } = await supabase
        .from('trades')
        .update({
          ...baseUpdate,
          ticker: editTicker.trim().toUpperCase() || null,
          direction: editDirection,
          entry: editEntry.trim() ? Number(editEntry) : null,
          stop_loss: editStop.trim() ? Number(editStop) : null,
          take_profit: editTarget.trim() ? Number(editTarget) : null,
          visible_date: normalizedDate,
        })
        .eq('id', targetTradeId);

      if (updateError && updateError.message?.toLowerCase().includes('permission denied')) {
        const retry = await supabase
          .from('trades')
          .update(baseUpdate)
          .eq('id', targetTradeId);
        updateError = retry.error;
      }

      if (updateError) throw updateError;
      if (futureNote.trim()) {
        setStoredTimeMachineNote(futureNote);
      }
      if (outcome === 'loss') {
        onSavedLoss?.();
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save trade details.');
    } finally {
      setSavingTagging(false);
    }
  }

  useEffect(() => {
    if (!result?.extracted) return;
    const ex = result.extracted;
    setEditTicker(ex.ticker ?? '');
    setEditDirection(ex.direction?.toLowerCase() === 'short' ? 'short' : 'long');
    setEditEntry(ex.entry != null ? String(ex.entry) : '');
    setEditStop(ex.stop_loss != null ? String(ex.stop_loss) : '');
    setEditTarget(ex.take_profit != null ? String(ex.take_profit) : '');
    setEditDate(ex.visible_date ?? '');
  }, [result]);

  if (!isOpen) return null;

  const extracted = result?.extracted;
  const isClosedOutcome = outcome !== 'open';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#131722]/50 dark:bg-black/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        className="w-full sm:max-w-[720px] max-h-[92vh] flex flex-col bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-t-xl sm:rounded-[10px] overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-[8px] border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex items-center justify-center shrink-0 mt-0.5">
              <ImagePlus className="h-[18px] w-[18px] text-[#787B86]" strokeWidth={1.5} />
            </div>
            <div>
              <h2
                id="upload-modal-title"
                className="text-[18px] sm:text-[19px] font-semibold leading-tight text-[#131722] dark:text-[#D1D4DC]"
              >
                {result ? 'Review & Tag Trade' : 'Import trade screenshot'}
              </h2>
              <p className="text-[13px] text-[#787B86] mt-1">
                {result
                  ? 'Confirm extracted levels and tag your execution before saving.'
                  : 'Upload a chart to extract trade details with AI.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {!result && limitReached && (
            <div className="rounded-lg border border-[#F59E0B]/40 bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-3.5 py-2.5 text-xs text-[#92400E] dark:text-[#FBBF24] flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Daily limit reached ({DAILY_FREE_LIMIT}/{DAILY_FREE_LIMIT} free AI screenshots today)
                </p>
                <p className="mt-0.5 leading-relaxed">
                  Add your own Gemini API key in <strong>Settings</strong> to upload more today, or
                  use <strong>Manual Entry</strong>.
                </p>
              </div>
            </div>
          )}

          {!result && !limitReached && !hasCustomKey && (
            <div className="flex items-center justify-between text-[11.5px] text-[#787B86] px-0.5">
              <span>Free daily AI uploads remaining</span>
              <span className="font-medium tabular-nums text-[#131722] dark:text-[#D1D4DC]">
                {Math.max(0, DAILY_FREE_LIMIT - usedToday)} of {DAILY_FREE_LIMIT} left today
              </span>
            </div>
          )}

          {/* Step 1: Upload Dropzone / Preview */}
          {!result && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                  e.target.value = '';
                }}
              />

              {processingFile ? (
                <div className="rounded-[8px] border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex flex-col items-center justify-center gap-2.5 py-14 px-4">
                  <Loader2 className="h-5 w-5 text-[#2962FF] animate-spin" strokeWidth={1.5} />
                  <p className="text-[13px] font-medium text-[#131722] dark:text-[#D1D4DC]">
                    Preparing screenshot…
                  </p>
                </div>
              ) : previewUrl ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!analyzing) setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`rounded-xl border overflow-hidden bg-[#F8F9FD] dark:bg-[#0F131A] transition-colors ${
                    isDragging
                      ? 'border-[#2962FF]'
                      : 'border-[#E0E3EB] dark:border-white/10'
                  }`}
                >
                  <div className="relative flex items-center justify-center bg-[#0B0E14]">
                    <img
                      src={previewUrl}
                      alt="Chart preview"
                      className="block max-w-full max-h-[420px] w-auto h-auto object-contain"
                    />

                    {analyzing && (
                      <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center">
                        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-[#2962FF]/30 overflow-hidden">
                          <div className="h-full w-1/3 bg-[#2962FF] animate-scan-progress" />
                        </div>
                        <div className="relative z-10 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#101217]/90 px-3.5 py-1.5 text-[12.5px] font-medium text-[#F1F2F4]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2962FF]" strokeWidth={1.5} />
                          <span>Analyzing chart levels...</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Integrated File Metadata Bar */}
                  <div className="px-3.5 py-2.5 border-t border-[#E0E3EB] dark:border-white/10 bg-[#F0F3FA]/70 dark:bg-[#14171D] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileImage
                        className="h-4 w-4 text-[#787B86] shrink-0"
                        strokeWidth={1.5}
                      />
                      <span className="text-[13px] font-medium text-[#131722] dark:text-[#D1D4DC] truncate">
                        {fileName}
                      </span>
                      {dimensions && (
                        <span className="text-[12px] text-[#787B86] tabular-nums shrink-0">
                          {dimensions.original}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="hidden sm:inline text-[11px] text-[#787B86]">
                        ⌘V / Ctrl+V to paste
                      </span>
                      <button
                        type="button"
                        disabled={analyzing}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Replace</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`rounded-[8px] border border-dashed py-14 px-6 text-center cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-[#2962FF] bg-[#E3ECFF]/40 dark:bg-[#2962FF]/10'
                      : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] hover:border-[#2962FF]/50'
                  }`}
                >
                  <div className="flex flex-col items-center gap-2">
                    <ImagePlus
                      className="h-7 w-7 text-[#787B86] mb-1"
                      strokeWidth={1.5}
                    />
                    <p className="text-[14px] font-medium text-[#131722] dark:text-[#D1D4DC]">
                      Drop your chart screenshot here
                    </p>
                    <p className="text-[13px] text-[#787B86]">or browse files</p>
                    <p className="text-[12px] text-[#787B86]/80 mt-2">
                      JPG, PNG, or WebP · Paste with{' '}
                      <kbd className="rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] px-1.5 py-0.5 text-[11px] font-mono text-[#131722] dark:text-[#D1D4DC]">
                        Ctrl+V
                      </kbd>
                    </p>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Step 2: Pre-Save Review & Tag Card */}
          {result && extracted && (
            <div className="space-y-4">
              {/* Compact Extracted Levels Top Strip */}
              <div className="rounded-lg border border-[#E0E3EB] dark:border-[#2A2E39] overflow-hidden">
                <div className="bg-[#F8F9FD] dark:bg-[#131722] border-b border-[#E0E3EB] dark:border-[#2A2E39] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#089981] dark:text-[#26A69A] shrink-0" />
                    <input
                      type="text"
                      maxLength={20}
                      value={editTicker}
                      onChange={(e) => setEditTicker(e.target.value.toUpperCase())}
                      placeholder="TICKER"
                      aria-label="Ticker"
                      className="w-28 rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] px-2 py-0.5 text-sm font-semibold text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#2962FF] focus:outline-none"
                    />
                    {extracted.timeframe && (
                      <span className="rounded bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] px-1.5 py-0.5 text-[11px] font-medium text-[#787B86]">
                        {extracted.timeframe}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setEditDirection((prev) => (prev === 'long' ? 'short' : 'long'))
                      }
                      title="Click to toggle Long / Short"
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold uppercase transition-colors ${
                        editDirection === 'long'
                          ? 'bg-[#E6F5F2] text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                          : 'bg-[#FDECEF] text-[#F23645] dark:bg-[#F23645]/15 dark:text-[#F23645]'
                      }`}
                    >
                      {editDirection === 'long' ? (
                        <ArrowUpRight className="h-3 w-3" />
                      ) : (
                        <ArrowDownRight className="h-3 w-3" />
                      )}
                      {editDirection}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#E6F5F2] dark:bg-[#26A69A]/15 text-[#089981] dark:text-[#26A69A] px-2 py-0.5 text-xs font-semibold tabular-nums">
                      R:R {formatRatio(extracted.risk_reward)}
                    </span>
                    {result.needs_review && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#FEF3C7] dark:bg-[#F59E0B]/15 border border-[#F59E0B]/30 px-2 py-0.5 text-xs font-medium text-[#B45309] dark:text-[#FBBF24]">
                        <AlertTriangle className="h-3 w-3" />
                        Needs Review
                      </span>
                    )}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#1E222D] p-3 grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs">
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
                      className="w-full rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-2 py-1 text-xs font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC] focus:border-[#2962FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium uppercase tracking-wider text-[#787B86] mb-1">
                      Stop
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editStop}
                      onChange={(e) => setEditStop(e.target.value)}
                      placeholder="—"
                      className="w-full rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-2 py-1 text-xs font-semibold tabular-nums text-[#F23645] focus:border-[#2962FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium uppercase tracking-wider text-[#787B86] mb-1">
                      Target
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editTarget}
                      onChange={(e) => setEditTarget(e.target.value)}
                      placeholder="—"
                      className="w-full rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-2 py-1 text-xs font-semibold tabular-nums text-[#089981] dark:text-[#26A69A] focus:border-[#2962FF] focus:outline-none"
                    />
                  </div>
                  <StripMetric label="R:R" value={formatRatio(extracted.risk_reward)} />
                  <StripMetric label="Move %" value={formatPercent(extracted.move_pct)} />
                  <div>
                    <label className="block text-[10px] font-medium uppercase tracking-wider text-[#787B86] mb-1">
                      Date
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      value={editDate}
                      onChange={(e) => {
                        const next = e.target.value;
                        if (next.length < editDate.length) {
                          setEditDate(next.replace(/[^\d/]/g, '').slice(0, 10));
                          return;
                        }
                        const digits = next.replace(/\D/g, '').slice(0, 8);
                        if (digits.length >= 5) {
                          setEditDate(`${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`);
                        } else if (digits.length === 4) {
                          setEditDate(`${digits.slice(0, 2)}/${digits.slice(2)}/`);
                        } else if (digits.length === 3) {
                          setEditDate(`${digits.slice(0, 2)}/${digits.slice(2)}`);
                        } else if (digits.length === 2) {
                          setEditDate(`${digits}/`);
                        } else {
                          setEditDate(digits);
                        }
                      }}
                      placeholder="DD/MM/YYYY"
                      className="w-full rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-2 py-1 text-xs font-semibold tabular-nums text-[#131722] dark:text-[#D1D4DC] focus:border-[#2962FF] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {result.needs_review && result.review_reasons.length > 0 && (
                <div className="rounded-md border border-[#F59E0B]/30 bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-3.5 py-2 text-xs text-[#92400E] dark:text-[#FBBF24]">
                  <span className="font-semibold">Please check: </span>
                  {result.review_reasons.map(formatReviewReason).join(' · ')}
                </div>
              )}

              {/* Outcome + Optional PnL + Good/Bad Loss + Fee + Hold Time */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className={isClosedOutcome ? 'sm:col-span-8' : 'sm:col-span-12'}>
                    <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5">
                      Outcome
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {PRE_SAVE_OUTCOMES.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setOutcome(opt.value);
                            if (opt.value !== 'loss') setLossType(null);
                          }}
                          className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                            outcome === opt.value
                              ? 'border-[#089981] bg-[#089981] text-white dark:border-[#26A69A] dark:bg-[#26A69A]'
                              : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {isClosedOutcome && (
                    <div className="sm:col-span-4">
                      <label
                        htmlFor="presave-pnl"
                        className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5"
                      >
                        PnL ($)
                      </label>
                      <input
                        id="presave-pnl"
                        type="number"
                        step="any"
                        value={pnlInput}
                        onChange={(e) => setPnlInput(e.target.value)}
                        placeholder="e.g. 240 or -100"
                        className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-xs tabular-nums text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {outcome === 'loss' && (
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
                        Good Loss (Followed Plan)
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
                        Bad Loss (Broke Rules)
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="presave-fee"
                      className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1"
                    >
                      Fee ($)
                    </label>
                    <input
                      id="presave-fee"
                      type="number"
                      step="any"
                      min="0"
                      value={feeInput}
                      onChange={(e) => setFeeInput(e.target.value)}
                      placeholder="e.g. 4.50"
                      className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-xs tabular-nums text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="presave-hold"
                      className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1"
                    >
                      Hold Time (min)
                    </label>
                    <input
                      id="presave-hold"
                      type="number"
                      min="0"
                      value={holdMinutesInput}
                      onChange={(e) => setHoldMinutesInput(e.target.value)}
                      placeholder="e.g. 45"
                      className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-xs tabular-nums text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Setup Tag */}
              <div>
                <label
                  htmlFor="presave-setup-tag"
                  className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5"
                >
                  Setup Tag
                </label>
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  {SETUP_TAG_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSetupTag(setupTag === preset ? '' : preset)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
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
                  id="presave-setup-tag"
                  type="text"
                  value={setupTag}
                  onChange={(e) => setSetupTag(e.target.value)}
                  placeholder="Or type a custom setup (e.g. VWAP Reclaim)"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                />
              </div>

              {/* Mistake Pills */}
              <div>
                <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5">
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
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-[#F23645]/40 bg-[#FDECEF] dark:bg-[#F23645]/15 text-[#F23645]'
                            : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Emotion & Execution Rating */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                <div className="sm:col-span-8">
                  <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5">
                    Emotion
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {EMOTION_PRESETS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setEmotion(emotion === em ? null : em)}
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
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

                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5">
                    Execution Rating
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
                          aria-label={`${stars} star execution`}
                          className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] p-1.5 hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              filled
                                ? 'fill-[#F59E0B] text-[#F59E0B]'
                                : 'text-[#787B86]'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Quick 1-Line Note */}
              <div>
                <label
                  htmlFor="presave-note"
                  className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5"
                >
                  {outcome === 'win' || outcome === 'open'
                    ? 'Quick Note (saved to What Went Well)'
                    : 'Quick Note (saved to Mistake Notes)'}
                </label>
                <input
                  id="presave-note"
                  type="text"
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  placeholder={
                    outcome === 'win' || outcome === 'open'
                      ? 'e.g. Waited for 5m candle close above resistance'
                      : 'e.g. Entered early before confirmation'
                  }
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-2 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
                />
              </div>
              {/* Note to Future Me input */}
              <div>
                <label
                  htmlFor="presave-future-note"
                  className="block text-xs font-medium text-[#787B86] mb-1"
                >
                  Note to Future Me (before next trade, optional)
                </label>
                <input
                  id="presave-future-note"
                  type="text"
                  value={futureNote}
                  onChange={(e) => setFutureNote(e.target.value)}
                  placeholder="e.g. Wait for retest before sizing up"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#2962FF] focus:outline-none"
                />
              </div>

              {/* Today's Locked Pre-Market Bias Reminder */}
              {todayBias && todayBias.trim() !== '' && (
                <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-3 py-2 text-xs text-[#787B86]">
                  <span className="font-medium text-[#131722] dark:text-[#D1D4DC]">
                    Morning Bias:{' '}
                  </span>
                  {todayBias}
                </div>
              )}

              {/* Time Machine Note Callout */}
              {existingTimeMachineNote && (
                <div className="rounded-md border border-[#2962FF]/30 bg-[#E3ECFF]/70 dark:bg-[#2962FF]/15 px-3 py-2 text-xs text-[#131722] dark:text-[#D1D4DC] flex items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold text-[#2962FF] dark:text-[#5B8DEF]">
                      Note from Past You:{' '}
                    </span>
                    <span>{existingTimeMachineNote}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStoredTimeMachineNote('');
                      setExistingTimeMachineNote('');
                    }}
                    className="shrink-0 text-[11px] font-medium text-[#2962FF] dark:text-[#5B8DEF] hover:underline"
                  >
                    Got it / Clear
                  </button>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="rounded-md border border-[#F23645]/30 bg-[#FDECEF] dark:bg-[#F23645]/10 px-3.5 py-2.5 text-xs text-[#F23645] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
              {/* Note to Future Me input */}
              <div>
                <label
                  htmlFor="presave-future-note"
                  className="block text-xs font-medium text-[#787B86] mb-1"
                >
                  Note to Future Me (before next trade, optional)
                </label>
                <input
                  id="presave-future-note"
                  type="text"
                  value={futureNote}
                  onChange={(e) => setFutureNote(e.target.value)}
                  placeholder="e.g. Wait for retest before sizing up"
                  className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-3 py-1.5 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#2962FF] focus:outline-none"
                />
              </div>

              {/* Today's Locked Pre-Market Bias Reminder */}
              {todayBias && todayBias.trim() !== '' && (
                <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-3 py-2 text-xs text-[#787B86]">
                  <span className="font-medium text-[#131722] dark:text-[#D1D4DC]">
                    Morning Bias:{' '}
                  </span>
                  {todayBias}
                </div>
              )}

              {/* Time Machine Note Callout */}
              {existingTimeMachineNote && (
                <div className="rounded-md border border-[#2962FF]/30 bg-[#E3ECFF]/70 dark:bg-[#2962FF]/15 px-3 py-2 text-xs text-[#131722] dark:text-[#D1D4DC] flex items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold text-[#2962FF] dark:text-[#5B8DEF]">
                      Note from Past You:{' '}
                    </span>
                    <span>{existingTimeMachineNote}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStoredTimeMachineNote('');
                      setExistingTimeMachineNote('');
                    }}
                    className="shrink-0 text-[11px] font-medium text-[#2962FF] dark:text-[#5B8DEF] hover:underline"
                  >
                    Got it / Clear
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex items-center justify-between gap-2">
          {result ? (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={savingTagging}
                className="text-xs font-medium text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] underline underline-offset-2"
              >
                Skip &amp; Close
              </button>

              <button
                type="button"
                disabled={savingTagging || tiltCountdown > 0}
                onClick={handleSaveReviewAndTag}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#2962FF] hover:bg-[#1E53E5] disabled:opacity-50 px-4 py-1.5 text-xs font-semibold text-white transition-colors tabular-nums"
              >
                {savingTagging && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {tiltCountdown > 0 ? `Breathe… ${tiltCountdown}s` : 'Save Trade'}
              </button>
            </>
          ) : (
            <>
              <div />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={onClose}
                  className="h-[40px] rounded-[8px] border border-[#E0E3EB] dark:border-white/10 bg-transparent hover:bg-[#F0F3FA] dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed px-[16px] text-[14px] font-medium text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!imageBase64 || processingFile || analyzing || limitReached}
                  onClick={handleAnalyze}
                  className="inline-flex h-[40px] items-center justify-center gap-2 rounded-[8px] bg-[#2962FF]/90 hover:bg-[#2962FF] active:bg-[#1E53E5] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] disabled:opacity-50 disabled:cursor-not-allowed px-[18px] text-[14px] font-medium text-white transition-colors"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                      <span>Extracting…</span>
                    </>
                  ) : (
                    <span>Extract trade</span>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function StripMetric({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'teal' | 'red';
}) {
  const valueColor =
    tone === 'teal'
      ? 'text-[#089981] dark:text-[#26A69A]'
      : tone === 'red'
        ? 'text-[#F23645]'
        : 'text-[#131722] dark:text-[#D1D4DC]';

  return (
    <div>
      <div className="text-[10px] font-medium uppercase tracking-wider text-[#787B86]">{label}</div>
      <div className={`mt-0.5 text-xs font-semibold tabular-nums truncate ${valueColor}`}>
        {value}
      </div>
    </div>
  );
}
