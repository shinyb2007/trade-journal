import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  FileImage,
  Loader2,
  ScanLine,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { computeFileSha256, downscaleImageToBase64, isAcceptedImageFile } from '../lib/image';
import { getStoredGeminiKey } from '../lib/storage';
import { SUPABASE_URL, isSupabaseConfigured } from '../lib/supabase';
import {
  formatPercent,
  formatPrice,
  formatRatio,
  normalizeAnalyzeResponse,
} from '../lib/format';
import type { NormalizedAnalyzeResult } from '../types/trade';

interface UploadScreenshotModalProps {
  isOpen: boolean;
  accessToken: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function UploadScreenshotModal({
  isOpen,
  accessToken,
  onClose,
  onSuccess,
}: UploadScreenshotModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [processingFile, setProcessingFile] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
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
  const [showRawJson, setShowRawJson] = useState(false);

  const resetState = useCallback(() => {
    setIsDragging(false);
    setProcessingFile(false);
    setAnalyzing(false);
    setError(null);
    setFileName(null);
    setImageHash(null);
    setImageBase64(null);
    setMimeType(null);
    setPreviewUrl(null);
    setDimensions(null);
    setResult(null);
    setShowRawJson(false);
  }, []);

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
    if (!isOpen) return;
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
  }, [isOpen, handleFile]);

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

  if (!isOpen) return null;

  const extracted = result?.extracted;
  const isLong = extracted?.direction?.toLowerCase() === 'long';
  const isShort = extracted?.direction?.toLowerCase() === 'short';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bento-card rounded-3xl shadow-2xl shadow-black/70 overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-2xl bg-[#C8F135]/15 border border-[#C8F135]/30 flex items-center justify-center text-[#C8F135]">
              <ScanLine className="h-4 w-4" />
            </div>
            <div>
              <h2 id="upload-modal-title" className="text-base font-bold text-slate-100">
                Chart Scanner
              </h2>
              <p className="text-xs text-slate-400">
                SHA-256 hash &amp; 1024px downscale before AI extraction
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:text-slate-100 hover:bg-white/5 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Dropzone with Laser Scanner */}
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
            className={`relative rounded-3xl border-2 border-dashed p-5 text-center transition-all ${
              analyzing ? 'cursor-wait' : 'cursor-pointer'
            } ${
              isDragging
                ? 'border-[#C8F135] bg-[#C8F135]/10 shadow-[0_0_32px_rgba(200,241,53,0.2)] animate-pulse'
                : 'border-white/15 bg-[#0D0F12]/80 hover:border-[#C8F135]/40 hover:bg-[#0D0F12]'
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
              <div className="flex flex-col items-center gap-2.5 py-6">
                <Loader2 className="h-7 w-7 text-[#C8F135] animate-spin" />
                <p className="text-sm font-medium text-slate-200">
                  Computing SHA-256 &amp; downscaling...
                </p>
              </div>
            ) : previewUrl ? (
              <div className="space-y-3">
                <div className="relative mx-auto max-h-60 w-fit overflow-hidden rounded-2xl border border-white/10 bg-[#0B0D0E]">
                  <img
                    src={previewUrl}
                    alt="Chart preview"
                    className={`max-h-60 object-contain transition-opacity ${
                      analyzing ? 'opacity-65' : 'opacity-100'
                    }`}
                  />

                  {/* Live Acid-Lime Horizontal Laser Scan Line */}
                  {analyzing && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                    >
                      <div className="absolute inset-x-0 h-1 bg-[#C8F135] shadow-[0_0_18px_4px_rgba(200,241,53,0.85)] animate-laser-scan" />
                      <div className="absolute inset-0 bg-gradient-to-b from-[#C8F135]/5 via-transparent to-[#C8F135]/5" />
                    </div>
                  )}
                </div>

                {analyzing ? (
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#C8F135]/15 border border-[#C8F135]/30 px-4 py-1.5 text-xs font-semibold text-[#C8F135] animate-pulse">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Scanning Image Hash &amp; Extracting Prices...</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-slate-200 font-semibold">
                      <FileImage className="h-3.5 w-3.5 text-[#C8F135]" />
                      {fileName}
                    </span>
                    {dimensions && (
                      <span className="font-mono text-[11px]">
                        {dimensions.original} → {dimensions.scaled}
                      </span>
                    )}
                    <span className="text-[#C8F135] hover:underline font-medium">
                      Click or drop to replace
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2.5 py-6">
                <div className="h-12 w-12 rounded-2xl bg-[#C8F135]/10 border border-[#C8F135]/30 flex items-center justify-center text-[#C8F135]">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-slate-100">
                  Drop chart screenshot or click to browse
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>JPG, PNG, WebP</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/5 border border-white/10 px-2 py-0.5 font-mono text-[11px] text-slate-200">
                    Ctrl + V
                  </span>
                  <span>to paste</span>
                </div>
              </div>
            )}
          </div>

          {imageHash && (
            <div className="rounded-2xl border border-white/5 bg-[#0D0F12] px-4 py-2.5 flex items-center justify-between gap-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 shrink-0">
                SHA-256
              </span>
              <code className="text-xs font-mono text-slate-300 truncate">{imageHash}</code>
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Crisp Off-White & Dark Trade Ticket Card */}
          {result && extracted && (
            <div className="rounded-3xl overflow-hidden border border-white/10 shadow-xl">
              {/* Off-white Ticket Header */}
              <div className="bg-[#F5F7F2] text-[#0B0D0E] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  <span className="text-lg font-extrabold tracking-tight">
                    {extracted.ticker || 'UNKNOWN'}
                  </span>
                  {extracted.timeframe && (
                    <span className="rounded-lg bg-[#0B0D0E]/10 px-2 py-0.5 text-xs font-mono font-bold">
                      {extracted.timeframe}
                    </span>
                  )}
                  {extracted.direction && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                        isLong
                          ? 'bg-emerald-600 text-white'
                          : isShort
                            ? 'bg-rose-600 text-white'
                            : 'bg-[#0B0D0E] text-white'
                      }`}
                    >
                      {isLong && <ArrowUpRight className="h-3 w-3 stroke-[2.5]" />}
                      {isShort && <ArrowDownRight className="h-3 w-3 stroke-[2.5]" />}
                      {extracted.direction}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#C8F135] text-[#0B0D0E] px-3 py-1 text-xs font-extrabold font-mono tabular-nums">
                    R:R {formatRatio(extracted.risk_reward)}
                  </span>
                  {result.needs_review && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 text-[#0B0D0E] px-2.5 py-1 text-xs font-bold">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Review
                    </span>
                  )}
                </div>
              </div>

              {/* Dark Ticket Body */}
              <div className="bg-[#0D0F12] p-5 space-y-4">
                {result.needs_review && (
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                    <p className="font-bold text-amber-300">Needs Review</p>
                    {result.review_reasons.length > 0 ? (
                      <ul className="mt-1 list-disc list-inside space-y-0.5 text-amber-200/90">
                        {result.review_reasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-0.5 text-amber-200/80">
                        One or more extracted fields require manual verification.
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <TicketField label="Entry" value={formatPrice(extracted.entry)} mono />
                  <TicketField
                    label="Stop Loss"
                    value={formatPrice(extracted.stop_loss)}
                    mono
                    tone="rose"
                  />
                  <TicketField
                    label="Take Profit"
                    value={formatPrice(extracted.take_profit)}
                    mono
                    tone="lime"
                  />
                  <TicketField label="Move %" value={formatPercent(extracted.move_pct)} mono />
                  <TicketField
                    label="Visible Date"
                    value={extracted.visible_date ?? '—'}
                    mono
                  />
                  <TicketField label="Ticker" value={extracted.ticker ?? '—'} />
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowRawJson((v) => !v)}
                    className="text-xs font-medium text-slate-400 hover:text-[#C8F135] underline underline-offset-2"
                  >
                    {showRawJson ? 'Hide raw JSON' : 'Show raw JSON'}
                  </button>
                  {showRawJson && (
                    <pre className="mt-2 max-h-48 overflow-auto rounded-2xl border border-white/10 bg-[#16191D] p-3.5 text-[11px] font-mono text-slate-300">
                      {JSON.stringify(
                        {
                          ticker: extracted.ticker,
                          timeframe: extracted.timeframe,
                          direction: extracted.direction,
                          entry: extracted.entry,
                          stop_loss: extracted.stop_loss,
                          take_profit: extracted.take_profit,
                          risk_reward: extracted.risk_reward,
                          move_pct: extracted.move_pct,
                          visible_date: extracted.visible_date,
                          needs_review: result.needs_review,
                          review_reasons: result.review_reasons,
                        },
                        null,
                        2
                      )}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/5 bg-[#16191D] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 bg-[#0D0F12] hover:bg-white/5 px-5 py-2 text-sm font-medium text-slate-200 transition-colors"
          >
            {result ? 'Done' : 'Cancel'}
          </button>

          {!result && (
            <button
              type="button"
              disabled={!imageBase64 || processingFile || analyzing}
              onClick={handleAnalyze}
              className="inline-flex items-center gap-2 rounded-full bg-[#C8F135] hover:bg-[#d5f754] disabled:opacity-50 disabled:cursor-not-allowed px-5 py-2 text-sm font-bold text-[#0B0D0E] transition-all shadow-[0_0_20px_rgba(200,241,53,0.2)]"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze &amp; Save Trade
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function TicketField({
  label,
  value,
  mono = false,
  tone = 'default',
}: {
  label: string;
  value: string;
  mono?: boolean;
  tone?: 'default' | 'lime' | 'rose';
}) {
  const valueColor =
    tone === 'lime'
      ? 'text-[#C8F135]'
      : tone === 'rose'
        ? 'text-rose-400'
        : 'text-slate-100';

  return (
    <div className="rounded-2xl border border-white/5 bg-[#16191D] px-3.5 py-2.5">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </div>
      <div
        className={`mt-0.5 text-sm font-bold truncate ${valueColor} ${
          mono ? 'font-mono tabular-nums' : ''
        }`}
      >
        {value}
      </div>
    </div>
  );
}
