import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { AlertTriangle, Loader2, Plus, Save, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  STATUS_OPTIONS,
  formatDate,
  formatPercent,
  formatPrice,
  formatRatio,
  getStatusBadgeClasses,
} from '../lib/format';
import type { Trade, TradeStatus } from '../types/trade';

interface TradeEditDrawerProps {
  trade: Trade | null;
  onClose: () => void;
  onUpdated: (updated: Trade) => void;
}

export function TradeEditDrawer({ trade, onClose, onUpdated }: TradeEditDrawerProps) {
  const [status, setStatus] = useState<TradeStatus>('unset');
  const [pnlInput, setPnlInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (trade) {
      setStatus(trade.status || 'unset');
      setPnlInput(trade.pnl !== null && trade.pnl !== undefined ? String(trade.pnl) : '');
      setTags(Array.isArray(trade.tags) ? trade.tags : []);
      setTagDraft('');
      setNotes(trade.notes ?? '');
      setError(null);
    }
  }, [trade]);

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

    // Include any pending tag text if user didn't press Enter
    const pendingTag = tagDraft.trim().replace(/^,+|,+$/g, '');
    const finalTags =
      pendingTag && !tags.includes(pendingTag) ? [...tags, pendingTag] : tags;

    setSaving(true);
    try {
      const { data, error: updateError } = await supabase
        .from('trades')
        .update({
          status,
          pnl: parsedPnl,
          tags: finalTags,
          notes: notes.trim() ? notes : null,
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="relative z-10 w-full max-w-lg bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 id="drawer-title" className="text-base font-semibold text-slate-100 truncate">
              {trade.ticker || 'Trade Details'}
            </h2>
            {trade.timeframe && (
              <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-mono text-slate-300">
                {trade.timeframe}
              </span>
            )}
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getStatusBadgeClasses(
                status
              )}`}
            >
              {status}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {trade.needs_review && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-300">Flagged for Review</p>
                  {trade.review_reasons && trade.review_reasons.length > 0 && (
                    <ul className="mt-1 list-disc list-inside space-y-0.5 text-amber-200/90">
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
              <h3 className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-2.5">
                Extracted Levels
              </h3>
              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <InfoCell label="Direction" value={trade.direction ?? '—'} capitalize />
                <InfoCell label="Entry" value={formatPrice(trade.entry)} mono />
                <InfoCell label="Stop Loss" value={formatPrice(trade.stop_loss)} mono />
                <InfoCell label="Take Profit" value={formatPrice(trade.take_profit)} mono />
                <InfoCell label="R:R" value={formatRatio(trade.risk_reward)} mono />
                <InfoCell label="Move %" value={formatPercent(trade.move_pct)} mono />
                <InfoCell
                  label="Visible Date"
                  value={trade.visible_date || formatDate(trade.created_at)}
                />
                <InfoCell label="Logged" value={formatDate(trade.created_at)} />
              </div>
            </div>

            <hr className="border-slate-800" />

            {/* Editable fields matching RLS update grant */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-2">Status</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatus(opt.value)}
                      className={`rounded-xl border py-2 text-xs font-medium transition-colors ${
                        status === opt.value
                          ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="trade-pnl" className="block text-xs font-medium text-slate-300 mb-1.5">
                  PnL ($)
                </label>
                <input
                  id="trade-pnl"
                  type="number"
                  step="any"
                  value={pnlInput}
                  onChange={(e) => setPnlInput(e.target.value)}
                  placeholder="e.g. 245.50 or -100"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label htmlFor="trade-tags" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Tags
                </label>
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-2 flex flex-wrap items-center gap-1.5 focus-within:border-emerald-500/60 focus-within:ring-2 focus-within:ring-emerald-500/20">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-800 border border-slate-700 px-2 py-1 text-xs text-slate-200"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                        className="text-slate-400 hover:text-rose-300"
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
                    className="flex-1 min-w-[140px] bg-transparent px-1.5 py-1 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none"
                  />
                  {tagDraft.trim() && (
                    <button
                      type="button"
                      onClick={() => addTag(tagDraft)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2 py-1 text-xs text-slate-200"
                    >
                      <Plus className="h-3 w-3" />
                      Add
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="trade-notes" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Notes
                </label>
                <textarea
                  id="trade-notes"
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Setup rationale, execution mistakes, market context..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-y"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/95 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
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
  mono = false,
  capitalize = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  capitalize?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2">
      <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{label}</div>
      <div
        className={`mt-0.5 text-xs font-medium text-slate-200 truncate ${
          mono ? 'font-mono tabular-nums' : ''
        } ${capitalize ? 'capitalize' : ''}`}
      >
        {value}
      </div>
    </div>
  );
}
