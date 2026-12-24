import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  ExternalLink,
  Newspaper,
  Plus,
  RefreshCw,
  VolumeX,
  X,
} from 'lucide-react';
import type { NewsItem, NewsPayload, Trade } from '../types/trade';
import { getStoredMutedKeywords, setStoredMutedKeywords } from '../lib/storage';

interface NewsSectionProps {
  trades: Trade[];
  newsPayload: NewsPayload | null;
  loading: boolean;
  error: string | null;
  onRefresh: (force?: boolean) => void;
}

function formatRelativeTime(iso: string): string {
  const ms = new Date(iso).getTime();
  if (!Number.isFinite(ms)) return '—';
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function getSentimentBadge(item: NewsItem) {
  if (item.mood === 'bullish') {
    return {
      label: 'Bullish',
      classes:
        'bg-[#E6F5F2] text-[#089981] border-[#089981]/20 dark:bg-[#26A69A]/15 dark:text-[#26A69A] dark:border-[#26A69A]/30',
    };
  }
  if (item.mood === 'bearish') {
    return {
      label: 'Bearish',
      classes:
        'bg-[#FDECEF] text-[#F23645] border-[#F23645]/20 dark:bg-[#F23645]/15 dark:border-[#F23645]/30',
    };
  }
  return {
    label: item.impact === 'high' ? 'Volatility' : 'Neutral',
    classes:
      item.impact === 'high'
        ? 'bg-[#FEF3C7] text-[#B45309] border-[#F59E0B]/30 dark:bg-[#F59E0B]/15 dark:text-[#FBBF24]'
        : 'bg-[#F0F3FA] text-[#787B86] border-[#E0E3EB] dark:bg-[#2A2E39] dark:text-[#9598A1] dark:border-[#2A2E39]',
  };
}

function formatEventTimeToIst(timeLabel: string): string {
  const match = /^(\d{1,2}):(\d{2})\s*EST$/i.exec(timeLabel.trim());
  if (!match) return timeLabel;
  const estHours = Number(match[1]);
  const estMinutes = Number(match[2]);
  const totalMinutes = (estHours * 60 + estMinutes + 10 * 60 + 30) % (24 * 60);
  const istHours = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const istMinutes = String(totalMinutes % 60).padStart(2, '0');
  return `${istHours}:${istMinutes} IST`;
}

export function NewsSection({
  trades,
  newsPayload,
  loading,
  error,
  onRefresh,
}: NewsSectionProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'my_tickers'>('all');
  const [mutedKeywords, setMutedKeywords] = useState<string[]>(() =>
    getStoredMutedKeywords()
  );
  const [muteDraft, setMuteDraft] = useState('');

  const myTickers = useMemo(() => {
    const set = new Set<string>();
    for (const t of trades) {
      const clean = t.ticker?.trim().toUpperCase();
      if (clean) set.add(clean);
    }
    return Array.from(set);
  }, [trades]);

  const allItems = newsPayload?.items ?? [];

  // Pre-Market 3-Bullet Brief: top 3 highest-impact headlines
  const topBrief = useMemo(() => {
    const rank = { high: 0, medium: 1, low: 2 };
    return [...allItems]
      .sort((a, b) => rank[a.impact] - rank[b.impact])
      .slice(0, 3);
  }, [allItems]);

  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      const lowerText = `${item.title} ${item.summary}`.toLowerCase();
      if (mutedKeywords.some((kw) => lowerText.includes(kw.toLowerCase()))) {
        return false;
      }
      if (filterMode === 'my_tickers') {
        if (myTickers.length === 0) return false;
        const upperText = `${item.title} ${item.summary}`.toUpperCase();
        return myTickers.some(
          (tk) => item.tickers.includes(tk) || upperText.includes(tk)
        );
      }
      return true;
    });
  }, [allItems, mutedKeywords, filterMode, myTickers]);

  function handleAddMute(e: FormEvent) {
    e.preventDefault();
    const cleaned = muteDraft.trim();
    if (!cleaned) return;
    if (!mutedKeywords.some((k) => k.toLowerCase() === cleaned.toLowerCase())) {
      const next = [...mutedKeywords, cleaned];
      setMutedKeywords(next);
      setStoredMutedKeywords(next);
    }
    setMuteDraft('');
  }

  function removeMute(kw: string) {
    const next = mutedKeywords.filter((k) => k !== kw);
    setMutedKeywords(next);
    setStoredMutedKeywords(next);
  }

  const mood = newsPayload?.market_mood ?? 'neutral';
  const moodBadge =
    mood === 'risk_on'
      ? {
          label: 'Risk-On',
          classes:
            'bg-[#E6F5F2] text-[#089981] border-[#089981]/25 dark:bg-[#26A69A]/15 dark:text-[#26A69A]',
        }
      : mood === 'risk_off'
        ? {
            label: 'Risk-Off',
            classes:
              'bg-[#FDECEF] text-[#F23645] border-[#F23645]/25 dark:bg-[#F23645]/15',
          }
        : {
            label: 'Neutral',
            classes:
              'bg-[#F0F3FA] text-[#787B86] border-[#E0E3EB] dark:bg-[#2A2E39] dark:text-[#9598A1]',
          };

  const lastUpdated = newsPayload?.fetched_at
    ? new Date(newsPayload.fetched_at).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  return (
    <section className="space-y-3">
      {/* Top Strip: Market Mood, Last Updated, Refresh */}
      <div className="pb-2.5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-[15px] font-semibold tracking-tight text-[#131722] dark:text-[#F1F2F4]">
            Market Headlines
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#787B86] tabular-nums">
            Updated {lastUpdated}
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={() => onRefresh(true)}
            title="Refresh"
            aria-label="Refresh market news"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#787B86] hover:text-[#131722] dark:hover:text-[#F1F2F4] hover:bg-[#F0F3FA] dark:hover:bg-[#2A2E39] disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* High-Impact Economic Calendar Mini-Strip */}
      {newsPayload?.economic_calendar && newsPayload.economic_calendar.length > 0 && (
        <div className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#787B86]">
            <Calendar className="h-4 w-4 text-[#2962FF]" />
            <span>Macro Calendar (IST)</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {newsPayload.economic_calendar.map((ev) => (
              <div
                key={ev.id}
                className="inline-flex items-center gap-2.5 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] px-3.5 py-2 text-[13px]"
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                    ev.impact === 'high' ? 'bg-[#F23645]' : 'bg-[#F59E0B]'
                  }`}
                />
                <span className="font-semibold text-[#131722] dark:text-[#D1D4DC]">
                  {ev.currency}
                </span>
                <span className="text-[#787B86]">{ev.title}</span>
                <span className="text-xs font-semibold text-[#2962FF] dark:text-[#5B8DEF] tabular-nums">
                  {formatEventTimeToIst(ev.time_label)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Graceful Error / Fallback Notice */}
      {error && (
        <div className="rounded-lg border border-[#F59E0B]/40 bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-4 py-3 text-xs text-[#92400E] dark:text-[#FBBF24] flex items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Live news feed unavailable</p>
              <p className="mt-0.5 opacity-90">
                {error} (Deploy the <code className="font-mono">fetch-news</code> Edge Function in Supabase to enable live RSS/Finnhub headlines.)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onRefresh(true)}
            className="shrink-0 rounded border border-[#F59E0B]/40 bg-white/80 dark:bg-[#131722] px-2.5 py-1 text-[11px] font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Pre-Market 3-Bullet Brief */}
      {topBrief.length > 0 && (
        <div className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-4 space-y-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#787B86]">
            10-Second Market Brief
          </h3>
          <ul className="space-y-1.5 text-xs text-[#131722] dark:text-[#D1D4DC]">
            {topBrief.map((item) => (
              <li key={item.id} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#089981] dark:bg-[#26A69A] shrink-0" />
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#2962FF] hover:underline leading-relaxed"
                >
                  <span className="font-medium">{item.title}</span>{' '}
                  <span className="text-[#787B86]">({item.source})</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Filter Bar & Headline Feed */}
      <div className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                filterMode === 'all'
                  ? 'bg-[#089981]/10 text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                  : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
              }`}
            >
              All ({Math.min(10, allItems.length)})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('my_tickers')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                filterMode === 'my_tickers'
                  ? 'bg-[#089981]/10 text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                  : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
              }`}
            >
              My Tickers ({myTickers.length})
            </button>
          </div>

          {/* Mute Keywords Input + Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <VolumeX className="h-3.5 w-3.5 text-[#787B86]" />
            {mutedKeywords.map((kw) => (
              <span
                key={kw}
                className="inline-flex items-center gap-1 rounded border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F0F3FA] dark:bg-[#131722] px-2 py-0.5 text-[11px] text-[#787B86]"
              >
                {kw}
                <button
                  type="button"
                  onClick={() => removeMute(kw)}
                  className="hover:text-[#F23645]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <form onSubmit={handleAddMute} className="inline-flex items-center gap-1">
              <input
                type="text"
                value={muteDraft}
                onChange={(e) => setMuteDraft(e.target.value)}
                placeholder="Mute keyword..."
                className="w-32 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] px-2.5 py-1 text-xs text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/70 focus:border-[#089981] focus:outline-none"
              />
              {muteDraft.trim() && (
                <button
                  type="submit"
                  className="rounded-md bg-[#E3ECFF] text-[#2962FF] p-1"
                  title="Mute keyword"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </form>
          </div>
        </div>

        {loading && allItems.length === 0 ? (
          <div className="p-4 space-y-2.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded bg-[#F0F3FA] dark:bg-[#2A2E39]/50 animate-pulse" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="px-6 py-12 text-center text-xs text-[#787B86]">
            {filterMode === 'my_tickers'
              ? myTickers.length === 0
                ? 'Log trades with ticker symbols to filter news for your watchlist.'
                : 'No current headlines mention your logged tickers.'
              : 'No headlines available. Click Refresh to fetch the latest market feed.'}
          </div>
        ) : (
          <div className="divide-y divide-[#E0E3EB] dark:divide-[#2A2E39]">
            {filteredItems.slice(0, 10).map((item) => {
              const badge = getSentimentBadge(item);
              const leftBorder =
                item.mood === 'bullish'
                  ? 'border-l-4 border-l-[#089981] dark:border-l-[#26A69A]'
                  : item.mood === 'bearish'
                    ? 'border-l-4 border-l-[#F23645]'
                    : item.impact === 'high'
                      ? 'border-l-4 border-l-[#F59E0B]'
                      : 'border-l-4 border-l-transparent';

              return (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`block px-4 py-3.5 hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]/40 transition-colors space-y-1 ${leftBorder}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] text-[#787B86]">
                      <span className="font-semibold text-[#131722] dark:text-[#D1D4DC]">
                        {item.source}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums">{formatRelativeTime(item.published_at)}</span>
                      {item.tickers.slice(0, 3).map((tk) => (
                        <span
                          key={tk}
                          className="rounded bg-[#E3ECFF] dark:bg-[#2962FF]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#2962FF] dark:text-[#5B8DEF]"
                        >
                          {tk}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                      <ExternalLink className="h-3 w-3 text-[#787B86]" />
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-[#131722] dark:text-[#D1D4DC] leading-snug">
                    {item.title}
                  </p>
                  {item.summary && item.summary !== item.title && (
                    <p className="text-[11px] text-[#787B86] line-clamp-1">{item.summary}</p>
                  )}
                </a>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
