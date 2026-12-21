import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { AlertTriangle, Loader2, Plus, Save, Sparkles, X } from 'lucide-react';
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

const MISTAKE_PRESETS = [
  'FOMO',
  'Overtrading',
  'Moved SL',
  'Early Exit',
  'Late Entry',
  'No Plan',
  'Revenge Trade',
  'Bad Sizing',
] as const;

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
  const [mistakeTags, setMistakeTags] = useState<string[]>([]);
  const [mistakeNotes, setMistakeNotes] = useState('');
  const [whatWentWell, setWhatWentWell] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (trade) {
      setStatus(trade.status || 'unset');
      setPnlInput(trade.pnl !== null && trade.pnl !== undefined ? String(trade.pnl) : '');
      setTags(Array.isArray(trade.tags) ? trade.tags : []);
      setTagDraft('');
      setNotes(trade.notes ?? '');
      setMistakeTags(Array.isArray(trade.mistake_tags) ? trade.mistake_tags : []);
      setMistakeNotes(trade.mistake_notes ?? '');
      setWhatWentWell(trade.what_went_well ?? '');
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

  function toggleMistakeTag(tag: string) {
    setMistakeTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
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
          mistake_tags: mistakeTags,
          mistake_notes: mistakeNotes.trim() ? mistakeNotes : null,
          what_went_well: whatWentWell.trim() ? whatWentWell : null,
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="relative z-10 w-full max-w-lg bg-[#16191D] border-l border-white/10 rounded-l-3xl h-full flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 id="drawer-title" className="text-lg font-extrabold text-slate-50 truncate">
              {trade.ticker || 'Trade Details'}
            </h2>
            {trade.timeframe && (
              <span className="rounded-lg bg-white/5 border border-white/10 px-2 py-0.5 text-xs font-mono text-slate-300">
                {trade.timeframe}
              </span>
            )}
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getStatusBadgeClasses(
                status
              )}`}
            >
              {status}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:text-slate-100 hover:bg-white/5 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {trade.needs_review && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-300">Flagged for Review</p>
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
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-3">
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
                  mono
                />
                <InfoCell label="Logged" value={formatDate(trade.created_at)} mono />
              </div>
            </div>

            <hr className="border-white/5" />

            {/* Outcome & PnL */}
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2.5">
                  Outcome Status
                </label>
                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatus(opt.value)}
                      className={`rounded-full border px-4 py-1.5 text-xs font-bold transition-all ${
                        status === opt.value
                          ? 'border-[#C8F135] bg-[#C8F135] text-[#0B0D0E] shadow-[0_0_16px_rgba(200,241,53,0.2)]'
                          : 'border-white/10 bg-[#0D0F12] text-slate-400 hover:text-slate-100 hover:border-white/20'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="trade-pnl" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  PnL ($)
                </label>
                <input
                  id="trade-pnl"
                  type="number"
                  step="any"
                  value={pnlInput}
                  onChange={(e) => setPnlInput(e.target.value)}
                  placeholder="e.g. 245.50 or -100"
                  className="w-full rounded-2xl border border-white/10 bg-[#0D0F12] px-4 py-2.5 text-sm font-mono tabular-nums text-slate-100 placeholder:text-slate-600 focus:border-[#C8F135]/70 focus:outline-none focus:ring-2 focus:ring-[#C8F135]/20"
                />
              </div>

              <div>
                <label htmlFor="trade-tags" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Setup Tags
                </label>
                <div className="rounded-2xl border border-white/10 bg-[#0D0F12] p-2.5 flex flex-wrap items-center gap-1.5 focus-within:border-[#C8F135]/70 focus-within:ring-2 focus-within:ring-[#C8F135]/20">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/10 px-2.5 py-1 text-xs font-medium text-slate-200"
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
                      className="inline-flex items-center gap-1 rounded-full bg-[#C8F135]/15 text-[#C8F135] hover:bg-[#C8F135]/25 px-2.5 py-1 text-xs font-semibold"
                    >
                      <Plus className="h-3 w-3" />
                      Add
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="trade-notes" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  General Notes
                </label>
                <textarea
                  id="trade-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Market context, higher timeframe bias, catalysts..."
                  className="w-full rounded-2xl border border-white/10 bg-[#0D0F12] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[#C8F135]/70 focus:outline-none focus:ring-2 focus:ring-[#C8F135]/20 resize-y"
                />
              </div>
            </div>

            <hr className="border-white/5" />

            {/* Trading Psychology: Mistakes & What Went Well */}
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <label className="text-xs font-semibold text-rose-300">
                    Mistakes
                  </label>
                  {mistakeTags.length > 0 && (
                    <span className="text-[11px] font-mono text-rose-400">
                      {mistakeTags.length} selected
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {MISTAKE_PRESETS.map((tag) => {
                    const active = mistakeTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleMistakeTag(tag)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? 'border-rose-500/60 bg-rose-500/20 text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.18)]'
                            : 'border-white/10 bg-[#0D0F12] text-slate-400 hover:text-slate-200 hover:border-white/20'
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
                  className="block text-xs font-semibold text-slate-300 mb-1.5"
                >
                  Mistake Notes
                </label>
                <textarea
                  id="trade-mistake-notes"
                  rows={2}
                  value={mistakeNotes}
                  onChange={(e) => setMistakeNotes(e.target.value)}
                  placeholder="What triggered the mistake? How to avoid it next time..."
                  className="w-full rounded-2xl border border-white/10 bg-[#0D0F12] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-rose-500/50 focus:outline-none focus:ring-2 focus:ring-rose-500/15 resize-y"
                />
              </div>

              <div>
                <label
                  htmlFor="trade-went-well"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#C8F135] mb-1.5"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>What Went Well</span>
                </label>
                <textarea
                  id="trade-went-well"
                  rows={2}
                  value={whatWentWell}
                  onChange={(e) => setWhatWentWell(e.target.value)}
                  placeholder="Waited for confirmation, respected stop loss, scaled cleanly..."
                  className="w-full rounded-2xl border border-white/10 bg-[#0D0F12] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[#C8F135]/70 focus:outline-none focus:ring-2 focus:ring-[#C8F135]/20 resize-y"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
                {error}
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
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-[#C8F135] hover:bg-[#d5f754] disabled:opacity-60 px-5 py-2 text-sm font-bold text-[#0B0D0E] transition-all shadow-[0_0_20px_rgba(200,241,53,0.2)]"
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
    <div className="rounded-2xl border border-white/5 bg-[#0D0F12] px-3 py-2.5">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
      <div
        className={`mt-0.5 text-xs font-semibold text-slate-200 truncate ${
          mono ? 'font-mono tabular-nums' : ''
        } ${capitalize ? 'capitalize' : ''}`}
      >
        {value}
      </div>
    </div>
  );
}
