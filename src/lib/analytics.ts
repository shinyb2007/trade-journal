import type { Trade } from '../types/trade';
import type { FeeMode } from './storage';

export const CLOSED_STATUSES = new Set(['win', 'loss', 'breakeven']);

export function getEffectivePnl(trade: Trade, feeMode: FeeMode): number | null {
  if (typeof trade.pnl !== 'number' || !Number.isFinite(trade.pnl)) return null;
  if (feeMode === 'net') {
    const fee =
      typeof trade.fee_amount === 'number' && Number.isFinite(trade.fee_amount)
        ? trade.fee_amount
        : 0;
    return trade.pnl - fee;
  }
  return trade.pnl;
}

export function isRuleViolation(trade: Trade): boolean {
  const hasMistakes = Array.isArray(trade.mistake_tags) && trade.mistake_tags.length > 0;
  return hasMistakes || trade.loss_type === 'bad_loss' || trade.is_rule_bypass === true;
}

export function getConsecutiveLosses(trades: Trade[]): number {
  const decided = trades
    .filter((t) => t.status === 'win' || t.status === 'loss')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  let count = 0;
  for (const t of decided) {
    if (t.status === 'loss') count += 1;
    else break;
  }
  return count;
}

export function getCurrentDrawdownPct(trades: Trade[], feeMode: FeeMode): number {
  const closed = trades
    .filter((t) => CLOSED_STATUSES.has(t.status) && getEffectivePnl(t, feeMode) !== null)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  if (closed.length === 0) return 0;

  let cumulative = 0;
  let peak = 0;
  for (const t of closed) {
    cumulative += getEffectivePnl(t, feeMode) ?? 0;
    if (cumulative > peak) peak = cumulative;
  }

  if (peak <= 0 || cumulative >= peak) return 0;
  const dd = ((peak - cumulative) / peak) * 100;
  return Math.min(99.9, Math.max(0, Number(dd.toFixed(1))));
}

/**
 * Flags trades logged within 15 minutes of a previous loss trade (or marked is_revenge_flag).
 */
export function detectTiltTradeIds(trades: Trade[]): Set<string> {
  const flagged = new Set<string>();
  const sortedAsc = [...trades].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  let lastLossTime: number | null = null;
  const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

  for (const t of sortedAsc) {
    const createdMs = new Date(t.created_at).getTime();
    if (t.is_revenge_flag === true) {
      flagged.add(t.id);
    } else if (
      lastLossTime !== null &&
      Number.isFinite(createdMs) &&
      createdMs - lastLossTime >= 0 &&
      createdMs - lastLossTime <= FIFTEEN_MINUTES_MS
    ) {
      flagged.add(t.id);
    }

    if (t.status === 'loss' && Number.isFinite(createdMs)) {
      lastLossTime = createdMs;
    }
  }

  return flagged;
}

export function formatHoldDuration(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes) || minutes < 0) {
    return '—';
  }
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTradeDayKey(trade: Trade): string | null {
  const raw = trade.visible_date || trade.created_at;
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return raw.trim();
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return toLocalDayKey(parsed);
}

export function getTradeRValue(trade: Trade): number | null {
  if (trade.status === 'win') {
    if (typeof trade.risk_reward === 'number' && Number.isFinite(trade.risk_reward) && trade.risk_reward > 0) {
      return trade.risk_reward;
    }
    return 1;
  }
  if (trade.status === 'loss') return -1;
  if (trade.status === 'breakeven') return 0;
  return null;
}

export function formatRMultiple(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(2)}R`;
}
