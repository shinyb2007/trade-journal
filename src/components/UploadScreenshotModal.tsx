import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  FileImage,
  Loader2,
  Star,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { computeFileSha256, downscaleImageToBase64, isAcceptedImageFile } from '../lib/image';
import {
  getStoredGeminiKey,
  getStoredTimeMachineNote,
  setLocalChartImage,
  setStoredTimeMachineNote,
  type PersonaId,
} from '../lib/storage';
import { getPersonaCopy } from '../lib/personas';
import { SUPABASE_URL, isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  EMOTION_PRESETS,
  MISTAKE_PRESETS,
  SETUP_TAG_PRESETS,
  formatPercent,
  formatPrice,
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

export function UploadScreenshotModal({
  isOpen,
  accessToken,
  persona,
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
  const [existingTimeMachineNote, setExistingTimeMachineNote] = useState(() =>
    getStoredTimeMachineNote()
  );
  const [tiltCountdown, setTiltCountdown] = useState(0);

  const personaCopy = getPersonaCopy(persona);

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
      setError('Unsupported file format. Please select a JPG, PNG, or WebP image.');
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

  async function handleAnalyze() {
    if (!imageBase64 || !mimeType || !imageHash) return;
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

      const { error: updateError } = await supabase
        .from('trades')
        .update({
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
        })
        .eq('id', targetTradeId);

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

  if (!isOpen) return null;

  const extracted = result?.extracted;
  const isLong = extracted?.direction?.toLowerCase() === 'long';
  const isShort = extracted?.direction?.toLowerCase() === 'short';
  const isClosedOutcome = outcome !== 'open';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#131722]/50 dark:bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between">
          <div>
            <h2 id="upload-modal-title" className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
              {result ? 'Review & Tag Trade' : 'Log Trade Screenshot'}
            </h2>
            <p className="text-xs text-[#787B86] mt-0.5">
              {result
                ? 'Confirm extracted levels and tag your execution before saving.'
                : 'SHA-256 hash & 1024px downscale before extraction'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Step 1: Upload Dropzone (hidden once extracted to keep Review & Tag clean) */}
          {!result && (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => {
                  if (!analyzing) fileInputRef.current?.click();
                }}
                className={`rounded-lg border border-dashed p-5 text-center transition-colors ${
                  analyzing ? 'cursor-wait' : 'cursor-pointer'
                } ${
                  isDragging
                    ? 'border-[#2962FF] bg-[#E3ECFF]/50 dark:bg-[#2962FF]/15'
                    : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F0F3FA]/70 dark:bg-[#131722]/70 hover:border-[#2962FF]/60 hover:bg-[#F8F9FD] dark:hover:bg-[#131722]'
                }`}
              >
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
                  <div className="flex flex-col items-center gap-2 py-5">
                    <Loader2 className="h-6 w-6 text-[#2962FF] animate-spin" />
                    <p className="text-xs font-medium text-[#131722] dark:text-[#D1D4DC]">
                      Computing SHA-256 &amp; downscaling...
                    </p>
                  </div>
                ) : previewUrl ? (
                  <div className="space-y-3">
                    <img
                      src={previewUrl}
                      alt="Chart preview"
                      className={`mx-auto max-h-56 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] object-contain bg-white dark:bg-[#131722] transition-opacity ${
                        analyzing ? 'opacity-70' : 'opacity-100'
                      }`}
                    />

                    {analyzing ? (
                      <div className="mx-auto max-w-xs space-y-2">
                        <div className="h-1.5 w-full rounded-full bg-[#E0E3EB] dark:bg-[#2A2E39] overflow-hidden">
                          <div className="h-full w-1/3 rounded-full bg-[#2962FF] animate-scan-progress" />
                        </div>
                        <p className="text-xs font-medium text-[#2962FF]">
                          {personaCopy.analyzingLine}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#787B86]">
                        <span className="inline-flex items-center gap-1.5 text-[#131722] dark:text-[#D1D4DC] font-medium">
                          <FileImage className="h-3.5 w-3.5 text-[#089981] dark:text-[#26A69A]" />
                          {fileName}
                        </span>
                        {dimensions && (
                          <span className="tabular-nums">
                            {dimensions.original} → {dimensions.scaled}
                          </span>
                        )}
                        <span className="text-[#2962FF] hover:underline font-medium">
                          Click or drop to replace
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-5">
                    <div className="h-10 w-10 rounded-md bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-center text-[#2962FF]">
                      <UploadCloud className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-semibold text-[#131722] dark:text-[#D1D4DC]">
                      Drop chart screenshot or click to browse
                    </p>
                    <p className="text-xs text-[#787B86]">
                      JPG, PNG, WebP · Press{' '}
                      <kbd className="rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] px-1.5 py-0.5 text-[11px] font-mono text-[#131722] dark:text-[#D1D4DC]">
                        Ctrl+V
                      </kbd>{' '}
                      to paste
                    </p>
                  </div>
                )}
              </div>

              {imageHash && (
                <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-3 py-2 flex items-center justify-between gap-3">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[#787B86] shrink-0">
                    SHA-256
                  </span>
                  <code className="text-xs font-mono text-[#131722] dark:text-[#D1D4DC] truncate">
                    {imageHash}
                  </code>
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
                    <span className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
                      {extracted.ticker || 'UNKNOWN'}
                    </span>
                    {extracted.timeframe && (
                      <span className="rounded bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] px-1.5 py-0.5 text-[11px] font-medium text-[#787B86]">
                        {extracted.timeframe}
                      </span>
                    )}
                    {extracted.direction && (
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
                        {extracted.direction}
                      </span>
                    )}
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

                <div className="bg-white dark:bg-[#1E222D] p-3 grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs">
                  <StripMetric label="Entry" value={formatPrice(extracted.entry)} />
                  <StripMetric label="Stop" value={formatPrice(extracted.stop_loss)} tone="red" />
                  <StripMetric
                    label="Target"
                    value={formatPrice(extracted.take_profit)}
                    tone="teal"
                  />
                  <StripMetric label="R:R" value={formatRatio(extracted.risk_reward)} />
                  <StripMetric label="Move %" value={formatPercent(extracted.move_pct)} />
                  <StripMetric label="Date" value={extracted.visible_date ?? '—'} />
                </div>
              </div>

              {result.needs_review && result.review_reasons.length > 0 && (
                <div className="rounded-md border border-[#F59E0B]/30 bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-3.5 py-2 text-xs text-[#92400E] dark:text-[#FBBF24]">
                  <span className="font-semibold">Review: </span>
                  {result.review_reasons.join(' · ')}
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
                  onClick={onClose}
                  className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] hover:bg-[#F0F3FA] dark:hover:bg-[#2A2E39] px-4 py-1.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!imageBase64 || processingFile || analyzing}
                  onClick={handleAnalyze}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#2962FF] hover:bg-[#1E53E5] disabled:opacity-50 disabled:cursor-not-allowed px-4 py-1.5 text-xs font-semibold text-white transition-colors"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Upload className="h-3.5 w-3.5" />
                      Analyze Screenshot
                    </>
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
