import type { ExtractedTradeFields, NormalizedAnalyzeResult, TradeStatus } from '../types/trade';

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  const abs = Math.abs(value);
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPrice(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  // Preserve precision for FX / crypto / equities without trailing noise
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 6,
  });
}

export function formatRatio(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${value.toFixed(2)}R`;
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  const d = ymd
    ? new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]))
    : new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const STATUS_OPTIONS: { value: TradeStatus; label: string }[] = [
  { value: 'unset', label: 'Unset' },
  { value: 'open', label: 'Open' },
  { value: 'win', label: 'Win' },
  { value: 'loss', label: 'Loss' },
  { value: 'breakeven', label: 'Breakeven' },
];

export const MISTAKE_PRESETS = [
  'FOMO',
  'Overtrading',
  'Moved SL',
  'Early Exit',
  'Late Entry',
  'No Plan',
  'Revenge Trade',
  'Bad Sizing',
] as const;

export const EMOTION_PRESETS = [
  'Calm',
  'Confident',
  'Anxious',
  'FOMO',
  'Tilted',
  'Bored',
] as const;

export const SETUP_TAG_PRESETS = [
  'Breakout',
  'Pullback',
  'Reversal',
  'Range',
  'ORB',
  'Trend Follow',
] as const;

export function getStatusBadgeClasses(status: TradeStatus | string | null | undefined): string {
  switch (status) {
    case 'win':
      return 'bg-[#E6F5F2] text-[#089981] border-[#089981]/20 dark:bg-[#26A69A]/15 dark:text-[#26A69A] dark:border-[#26A69A]/30';
    case 'loss':
      return 'bg-[#FDECEF] text-[#F23645] border-[#F23645]/20 dark:bg-[#F23645]/15 dark:text-[#F23645] dark:border-[#F23645]/30';
    case 'open':
      return 'bg-[#E3ECFF] text-[#2962FF] border-[#2962FF]/20 dark:bg-[#2962FF]/15 dark:text-[#5B8DEF] dark:border-[#2962FF]/30';
    case 'breakeven':
      return 'bg-[#FEF3C7] text-[#B45309] border-[#F59E0B]/30 dark:bg-[#F59E0B]/15 dark:text-[#FBBF24] dark:border-[#F59E0B]/30';
    case 'unset':
    default:
      return 'bg-[#F0F3FA] text-[#787B86] border-[#E0E3EB] dark:bg-[#2A2E39]/60 dark:text-[#9598A1] dark:border-[#2A2E39]';
  }
}

function toNullableNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function toNullableString(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null;
  return String(v);
}

/**
 * Normalizes responses from `/functions/v1/analyze-trade` whether fields sit at
 * top-level or nested under `trade` / `extracted` / `data`.
 */
export function normalizeAnalyzeResponse(payload: unknown): NormalizedAnalyzeResult {
  const raw = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const source = (
    (raw.trade as Record<string, unknown> | undefined) ??
    (raw.extracted as Record<string, unknown> | undefined) ??
    (raw.data as Record<string, unknown> | undefined) ??
    raw
  );

  const extracted: ExtractedTradeFields = {
    ticker: toNullableString(source.ticker),
    timeframe: toNullableString(source.timeframe),
    direction: toNullableString(source.direction),
    entry: toNullableNumber(source.entry),
    stop_loss: toNullableNumber(source.stop_loss),
    take_profit: toNullableNumber(source.take_profit),
    risk_reward: toNullableNumber(source.risk_reward),
    move_pct: toNullableNumber(source.move_pct),
    visible_date: toNullableString(source.visible_date),
  };

  const needsReview = Boolean(raw.needs_review ?? source.needs_review ?? false);
  const rawReasons = raw.review_reasons ?? source.review_reasons;
  const reviewReasons: string[] = Array.isArray(rawReasons)
    ? rawReasons.map((r) => String(r)).filter(Boolean)
    : typeof rawReasons === 'string' && rawReasons.trim()
      ? [rawReasons.trim()]
      : [];

  const tradeId = toNullableString(raw.trade_id ?? raw.id ?? source.id);

  return {
    tradeId,
    extracted,
    needs_review: needsReview,
    review_reasons: reviewReasons,
    raw,
  };
}
