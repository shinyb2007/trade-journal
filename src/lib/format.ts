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
  const d = new Date(value);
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

export function getStatusBadgeClasses(status: TradeStatus | string | null | undefined): string {
  switch (status) {
    case 'win':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'loss':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    case 'open':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    case 'breakeven':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'unset':
    default:
      return 'bg-slate-800 text-slate-300 border-slate-700';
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

  return {
    extracted,
    needs_review: needsReview,
    review_reasons: reviewReasons,
    raw,
  };
}
