import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileImage,
  Loader2,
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

  // Support Ctrl+V paste when modal is open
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl shadow-black/60 overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 id="upload-modal-title" className="text-base font-semibold text-slate-100">
              Upload Chart Screenshot
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Client-side SHA-256 hash &amp; 1024px downscale before AI extraction
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
              isDragging
                ? 'border-emerald-400 bg-emerald-500/10'
                : 'border-slate-700/80 bg-slate-950/60 hover:border-slate-600 hover:bg-slate-950'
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
              <div className="flex flex-col items-center gap-2 py-4">
                <Loader2 className="h-7 w-7 text-emerald-400 animate-spin" />
                <p className="text-sm text-slate-300">Hashing &amp; downscaling image...</p>
              </div>
            ) : previewUrl ? (
              <div className="space-y-3">
                <img
                  src={previewUrl}
                  alt="Chart preview"
                  className="mx-auto max-h-56 rounded-xl border border-slate-800 object-contain bg-slate-950"
                />
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5 text-slate-200 font-medium">
                    <FileImage className="h-3.5 w-3.5 text-emerald-400" />
                    {fileName}
                  </span>
                  {dimensions && (
                    <span>
                      {dimensions.original} → {dimensions.scaled}
                    </span>
                  )}
                  <span className="text-emerald-400 hover:underline">Click or drop to replace</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-4">
                <div className="h-11 w-11 rounded-xl bg-slate-800/80 flex items-center justify-center text-slate-300">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium text-slate-200">
                  Drop chart screenshot here, click to browse, or paste (Ctrl+V)
                </p>
                <p className="text-xs text-slate-500">Supports JPG, PNG, and WebP</p>
              </div>
            )}
          </div>

          {imageHash && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 shrink-0">
                SHA-256
              </span>
              <code className="text-xs font-mono text-slate-300 truncate">{imageHash}</code>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Extraction Result */}
          {result && extracted && (
            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span className="text-sm font-semibold text-slate-100">Extracted Trade Data</span>
                </div>

                {result.needs_review && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Needs Review
                  </span>
                )}
              </div>

              {result.needs_review && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                  <p className="font-semibold text-amber-300">Review Reasons:</p>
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
                <FieldBox label="Ticker" value={extracted.ticker ?? '—'} />
                <FieldBox label="Timeframe" value={extracted.timeframe ?? '—'} />
                <FieldBox
                  label="Direction"
                  value={extracted.direction ?? '—'}
                  className="capitalize"
                />
                <FieldBox label="Entry" value={formatPrice(extracted.entry)} mono />
                <FieldBox label="Stop Loss" value={formatPrice(extracted.stop_loss)} mono />
                <FieldBox label="Take Profit" value={formatPrice(extracted.take_profit)} mono />
                <FieldBox label="Risk : Reward" value={formatRatio(extracted.risk_reward)} mono />
                <FieldBox label="Move %" value={formatPercent(extracted.move_pct)} mono />
                <FieldBox label="Visible Date" value={extracted.visible_date ?? '—'} />
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowRawJson((v) => !v)}
                  className="text-xs text-slate-400 hover:text-slate-200 underline underline-offset-2"
                >
                  {showRawJson ? 'Hide raw JSON' : 'Show raw JSON'}
                </button>
                {showRawJson && (
                  <pre className="mt-2 max-h-48 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px] font-mono text-slate-300">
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
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition-colors"
          >
            {result ? 'Done' : 'Cancel'}
          </button>

          {!result && (
            <button
              type="button"
              disabled={!imageBase64 || processingFile || analyzing}
              onClick={handleAnalyze}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 text-sm font-semibold text-slate-950 transition-colors"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing...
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

function FieldBox({
  label,
  value,
  mono = false,
  className = '',
}: {
  label: string;
  value: string;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800/90 bg-slate-900/80 px-3 py-2">
      <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
        {label}
      </div>
      <div
        className={`mt-0.5 text-sm font-medium text-slate-100 truncate ${
          mono ? 'font-mono tabular-nums' : ''
        } ${className}`}
      >
        {value}
      </div>
    </div>
  );
}
