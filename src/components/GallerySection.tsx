import { useEffect, useMemo, useState } from 'react';
import { Award, Image as ImageIcon, Skull } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getLocalChartImage, type FeeMode } from '../lib/storage';
import { formatRMultiple, getEffectivePnl, getTradeRValue } from '../lib/analytics';
import { formatCurrency, formatDate } from '../lib/format';
import type { Trade } from '../types/trade';

export type GalleryTab = 'hall_of_fame' | 'graveyard';

interface GallerySectionProps {
  trades: Trade[];
  feeMode: FeeMode;
  blurBalance: boolean;
  rOnlyMode: boolean;
  activeTab: GalleryTab;
  onChangeTab: (tab: GalleryTab) => void;
  onSelectTrade: (trade: Trade) => void;
}

export function GallerySection({
  trades,
  feeMode,
  blurBalance,
  rOnlyMode,
  activeTab,
  onChangeTab,
  onSelectTrade,
}: GallerySectionProps) {
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});

  const hallOfFame = useMemo(() => {
    return trades
      .filter((t) => t.status === 'win')
      .sort((a, b) => {
        const aHasWell = a.what_went_well && a.what_went_well.trim() ? 1 : 0;
        const bHasWell = b.what_went_well && b.what_went_well.trim() ? 1 : 0;
        if (aHasWell !== bHasWell) return bHasWell - aHasWell;
        const rA = getTradeRValue(a) ?? 0;
        const rB = getTradeRValue(b) ?? 0;
        if (rA !== rB) return rB - rA;
        return (getEffectivePnl(b, feeMode) ?? 0) - (getEffectivePnl(a, feeMode) ?? 0);
      })
      .slice(0, 6);
  }, [trades, feeMode]);

  const graveyard = useMemo(() => {
    return trades
      .filter(
        (t) =>
          t.status === 'loss' ||
          t.loss_type === 'bad_loss' ||
          (Array.isArray(t.mistake_tags) && t.mistake_tags.length > 0)
      )
      .sort((a, b) => {
        const pnlA = getEffectivePnl(a, feeMode) ?? 0;
        const pnlB = getEffectivePnl(b, feeMode) ?? 0;
        return pnlA - pnlB;
      })
      .slice(0, 6);
  }, [trades, feeMode]);

  const visibleTrades = activeTab === 'hall_of_fame' ? hallOfFame : graveyard;

  useEffect(() => {
    let active = true;
    const pathsToLoad = visibleTrades
      .map((t) => t.image_path)
      .filter((p): p is string => typeof p === 'string' && p.length > 0 && !signedUrls[p]);

    if (pathsToLoad.length === 0) return;

    async function fetchUrls() {
      const updates: Record<string, string> = {};
      await Promise.all(
        pathsToLoad.map(async (path) => {
          try {
            const { data } = await supabase.storage
              .from('screenshots')
              .createSignedUrl(path, 3600);
            if (data?.signedUrl) {
              updates[path] = data.signedUrl;
            }
          } catch {
            // Ignore missing storage objects
          }
        })
      );
      if (active && Object.keys(updates).length > 0) {
        setSignedUrls((prev) => ({ ...prev, ...updates }));
      }
    }

    void fetchUrls();
    return () => {
      active = false;
    };
  }, [visibleTrades, signedUrls]);

  const blurClass = !rOnlyMode && blurBalance ? 'blur-sm hover:blur-none transition-all' : '';

  return (
    <div
      id="gallery-section"
      className="bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-[#E0E3EB] dark:border-[#2A2E39]">
        <div className="flex items-center gap-2">
          {activeTab === 'hall_of_fame' ? (
            <Award className="h-4 w-4 text-[#089981] dark:text-[#26A69A]" />
          ) : (
            <Skull className="h-4 w-4 text-[#F23645]" />
          )}
          <h2 className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
            {activeTab === 'hall_of_fame' ? 'Hall of Fame' : 'Chart Graveyard'}
          </h2>
        </div>

        <div className="inline-flex rounded-md bg-[#F0F3FA] dark:bg-[#131722] p-0.5 border border-[#E0E3EB] dark:border-[#2A2E39] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onChangeTab('hall_of_fame')}
            className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
              activeTab === 'hall_of_fame'
                ? 'bg-white dark:bg-[#2A2E39] text-[#089981] dark:text-[#26A69A]'
                : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
            }`}
          >
            Hall of Fame
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('graveyard')}
            className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
              activeTab === 'graveyard'
                ? 'bg-white dark:bg-[#2A2E39] text-[#F23645]'
                : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
            }`}
          >
            Chart Graveyard
          </button>
        </div>
      </div>

      {visibleTrades.length === 0 ? (
        <div className="rounded-md border border-dashed border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] py-8 px-4 text-center text-xs text-[#787B86]">
          {activeTab === 'hall_of_fame'
            ? 'Log winning trades with "What Went Well" reflections to feature them in your Hall of Fame.'
            : 'No losses or mistake-tagged trades in the graveyard yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleTrades.map((t) => {
            const thumb =
              getLocalChartImage(t.id) ?? (t.image_path ? signedUrls[t.image_path] : undefined);
            const effPnl = getEffectivePnl(t, feeMode);
            const rVal = getTradeRValue(t);
            const isLong = t.direction?.toLowerCase() === 'long';
            const reflection =
              activeTab === 'hall_of_fame'
                ? t.what_went_well || t.notes || 'Clean winning execution.'
                : t.mistake_notes ||
                  (t.mistake_tags?.length ? t.mistake_tags.join(', ') : '') ||
                  t.notes ||
                  'Review this setup.';

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTrade(t)}
                className="text-left rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]/40 overflow-hidden transition-colors flex flex-col"
              >
                <div className="h-28 w-full bg-[#F0F3FA] dark:bg-[#1E222D] border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-center overflow-hidden">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={`${t.ticker ?? 'Trade'} chart`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-[#787B86]">
                      <ImageIcon className="h-5 w-5 opacity-60" />
                      <span className="text-[10px]">No chart preview</span>
                    </div>
                  )}
                </div>

                <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-semibold text-[#131722] dark:text-[#D1D4DC] truncate">
                        {t.ticker || 'UNKNOWN'}
                      </span>
                      {t.direction && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            isLong
                              ? 'bg-[#E6F5F2] text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                              : 'bg-[#FDECEF] text-[#F23645] dark:bg-[#F23645]/15'
                          }`}
                        >
                          {t.direction}
                        </span>
                      )}
                    </div>

                    <span
                      className={`text-xs font-semibold tabular-nums ${blurClass} ${
                        activeTab === 'hall_of_fame'
                          ? 'text-[#089981] dark:text-[#26A69A]'
                          : 'text-[#F23645]'
                      }`}
                    >
                      {rOnlyMode
                        ? formatRMultiple(rVal)
                        : effPnl !== null
                          ? formatCurrency(effPnl)
                          : formatRMultiple(rVal)}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#787B86] line-clamp-2 leading-relaxed">
                    {reflection}
                  </p>

                  <div className="pt-1 text-[10px] text-[#787B86] tabular-nums">
                    {t.visible_date || formatDate(t.created_at)}
                    {t.setup_tag ? ` · ${t.setup_tag}` : ''}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
