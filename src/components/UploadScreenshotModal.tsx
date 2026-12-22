import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  FileImage,
  Loader2,
  Upload,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#131722]/50 dark:bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between">
          <div>
            <h2 id="upload-modal-title" className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
              Upload Screenshot
            </h2>
            <p className="text-xs text-[#787B86] mt-0.5">
              SHA-256 hash &amp; 1024px downscale before extraction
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
          {/* Dropzone */}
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
                    <p className="text-xs font-medium text-[#2962FF]">Analyzing screenshot...</p>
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

          {error && (
            <div className="rounded-md border border-[#F23645]/30 bg-[#FDECEF] dark:bg-[#F23645]/10 px-3.5 py-2.5 text-xs text-[#F23645] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Extracted Result Card */}
          {result && extracted && (
            <div className="rounded-lg border border-[#E0E3EB] dark:border-[#2A2E39] overflow-hidden">
              <div className="bg-[#F8F9FD] dark:bg-[#131722] border-b border-[#E0E3EB] dark:border-[#2A2E39] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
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
                  <span className="rounded bg-[#E6F5F2] dark:bg-[#26A69A]/15 text-[#089981] dark:text-[#26A69A] px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                    R:R {formatRatio(extracted.risk_reward)}
                  </span>
                  {result.needs_review && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#FEF3C7] dark:bg-[#F59E0B]/15 border border-[#F59E0B]/30 px-2 py-0.5 text-xs font-medium text-[#B45309] dark:text-[#FBBF24]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Needs Review
                    </span>
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-[#1E222D] p-4 space-y-3.5">
                {result.needs_review && (
                  <div className="rounded-md border border-[#F59E0B]/30 bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-3.5 py-2.5 text-xs text-[#92400E] dark:text-[#FBBF24]">
                    <p className="font-semibold">Review Reasons:</p>
                    {result.review_reasons.length > 0 ? (
                      <ul className="mt-1 list-disc list-inside space-y-0.5">
                        {result.review_reasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-0.5">
                        One or more extracted fields require manual verification.
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <TicketField label="Entry" value={formatPrice(extracted.entry)} />
                  <TicketField label="Stop Loss" value={formatPrice(extracted.stop_loss)} tone="red" />
                  <TicketField
                    label="Take Profit"
                    value={formatPrice(extracted.take_profit)}
                    tone="teal"
                  />
                  <TicketField label="Move %" value={formatPercent(extracted.move_pct)} />
                  <TicketField label="Visible Date" value={extracted.visible_date ?? '—'} />
                  <TicketField label="Ticker" value={extracted.ticker ?? '—'} />
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowRawJson((v) => !v)}
                    className="text-xs font-medium text-[#787B86] hover:text-[#089981] dark:hover:text-[#26A69A] underline underline-offset-2"
                  >
                    {showRawJson ? 'Hide raw JSON' : 'Show raw JSON'}
                  </button>
                  {showRawJson && (
                    <pre className="mt-2 max-h-44 overflow-auto rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] p-3 text-[11px] font-mono text-[#131722] dark:text-[#D1D4DC]">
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
        <div className="px-5 py-3.5 border-t border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#1E222D] hover:bg-[#F0F3FA] dark:hover:bg-[#2A2E39] px-4 py-1.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] transition-colors"
          >
            {result ? 'Done' : 'Cancel'}
          </button>

          {!result && (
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
    <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-3 py-2">
      <div className="text-[10px] font-medium uppercase tracking-wider text-[#787B86]">{label}</div>
      <div className={`mt-0.5 text-xs font-semibold tabular-nums truncate ${valueColor}`}>
        {value}
      </div>
    </div>
  );
}
