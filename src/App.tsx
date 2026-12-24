import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { SUPABASE_URL, isSupabaseConfigured, supabase } from './lib/supabase';
import {
  getStoredBlurBalance,
  getStoredCooldownUntil,
  getStoredDisplayName,
  getStoredFeeMode,
  getStoredGeminiKey,
  getStoredOnboardingDone,
  getStoredPersona,
  getStoredROnlyMode,
  getStoredTheme,
  setStoredBlurBalance,
  setStoredCooldownUntil,
  setStoredFeeMode,
  setStoredOnboardingDone,
  setStoredPersona,
  setStoredROnlyMode,
  setStoredTheme,
  type FeeMode,
  type PersonaId,
  type ThemePreference,
} from './lib/storage';
import { toLocalDayKey } from './lib/analytics';
import type { DailyLog, NewsPayload, Trade } from './types/trade';
import { AuthScreen } from './components/AuthScreen';
import { SidebarNav, TopToolbar, type NavSection } from './components/Header';
import { CoolingOffBanner } from './components/CoolingOffBanner';
import { GreetingBar } from './components/GreetingBar';
import { ActionHub } from './components/ActionHub';
import { SummaryCards } from './components/SummaryCards';
import { AnalyticsSection, type AnalyticsTab } from './components/AnalyticsSection';
import { AnalyticsPage } from './components/AnalyticsPage';
import { TradesTable } from './components/TradesTable';
import { UploadScreenshotModal } from './components/UploadScreenshotModal';
import { ManualTradeModal } from './components/ManualTradeModal';
import { TradeEditDrawer } from './components/TradeEditDrawer';
import { SettingsModal } from './components/SettingsModal';
import { RiskCalculatorModal } from './components/RiskCalculatorModal';
import { PreMarketModal } from './components/PreMarketModal';
import { ShutdownModal } from './components/ShutdownModal';
import { CommandBar } from './components/CommandBar';
import { CheatSheetDrawer } from './components/CheatSheetDrawer';
import { NewsSection } from './components/NewsSection';
import { OnboardingTour } from './components/OnboardingTour';
import type { GalleryTab } from './components/GallerySection';

function resolveUserName(session: Session | null, customName: string): string {
  if (customName.trim()) return customName.trim();
  if (!session) return '';
  const meta = session.user.user_metadata as Record<string, unknown> | undefined;
  const metaName =
    (typeof meta?.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta?.name === 'string' && meta.name.trim()) ||
    '';
  if (metaName) return metaName.split(/\s+/)[0];
  const email = session.user.email ?? '';
  const prefix = email.split('@')[0] ?? '';
  if (!prefix) return '';
  return prefix.charAt(0).toUpperCase() + prefix.slice(1);
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [trades, setTrades] = useState<Trade[]>([]);
  const [tradesLoading, setTradesLoading] = useState(false);
  const [tradesError, setTradesError] = useState<string | null>(null);
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([]);
  const [newsPayload, setNewsPayload] = useState<NewsPayload | null>(null);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>('journal');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [riskCalcOpen, setRiskCalcOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preMarketOpen, setPreMarketOpen] = useState(false);
  const [preMarketMode, setPreMarketMode] = useState<'checkin' | 'offday'>('checkin');
  const [shutdownOpen, setShutdownOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(() => !getStoredOnboardingDone());
  const [syncedRuleVersion, setSyncedRuleVersion] = useState(0);

  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [filteredTradeIds, setFilteredTradeIds] = useState<string[]>([]);
  const [highlightedTradeId, setHighlightedTradeId] = useState<string | null>(null);

  const [hasCustomGeminiKey, setHasCustomGeminiKey] = useState(() => Boolean(getStoredGeminiKey()));
  const [customDisplayName, setCustomDisplayName] = useState(() => getStoredDisplayName());
  const [feeMode, setFeeMode] = useState<FeeMode>(() => getStoredFeeMode());
  const [blurBalance, setBlurBalance] = useState<boolean>(() => getStoredBlurBalance());
  const [rOnlyMode, setROnlyMode] = useState<boolean>(() => getStoredROnlyMode());
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(() => getStoredCooldownUntil());
  const [persona, setPersona] = useState<PersonaId>(() => getStoredPersona());
  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>('overview');
  const [galleryTab, setGalleryTab] = useState<GalleryTab>('hall_of_fame');

  const [theme, setTheme] = useState<ThemePreference>(() => getStoredTheme());
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    setSystemPrefersDark(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  function handleChangeTheme(next: ThemePreference) {
    setTheme(next);
    setStoredTheme(next);
  }

  function handleChangeFeeMode(next: FeeMode) {
    setFeeMode(next);
    setStoredFeeMode(next);
  }

  function handleToggleBlurBalance() {
    setBlurBalance((prev) => {
      const next = !prev;
      setStoredBlurBalance(next);
      return next;
    });
  }

  function handleToggleROnly() {
    setROnlyMode((prev) => {
      const next = !prev;
      setStoredROnlyMode(next);
      return next;
    });
  }

  function startCooldown() {
    const until = Date.now() + 15 * 60 * 1000;
    setCooldownUntil(until);
    setStoredCooldownUntil(until);
  }

  function dismissCooldown() {
    setCooldownUntil(null);
    setStoredCooldownUntil(null);
  }

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const fetchTrades = useCallback(async () => {
    if (!session) return;
    setTradesLoading(true);
    setTradesError(null);

    try {
      const { data, error } = await supabase
        .from('trades')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTrades((data as Trade[]) ?? []);
    } catch (err) {
      setTradesError(err instanceof Error ? err.message : 'Unable to fetch trades.');
    } finally {
      setTradesLoading(false);
    }
  }, [session]);

  const fetchDailyLogs = useCallback(async () => {
    if (!session) return;
    try {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 90);
      const cutoffKey = toLocalDayKey(cutoff);

      const { data, error } = await supabase
        .from('daily_logs')
        .select('*')
        .gte('day', cutoffKey)
        .order('day', { ascending: false });

      if (!error && data) {
        setDailyLogs(data as DailyLog[]);
      }
    } catch {
      // Ignore if daily_logs is empty or unavailable
    }
  }, [session]);

  const fetchNews = useCallback(
    async (force = false) => {
      if (!session) return;
      setNewsLoading(true);
      setNewsError(null);

      try {
        if (isSupabaseConfigured && SUPABASE_URL) {
          const endpoint = `${SUPABASE_URL.replace(/\/+$/, '')}/functions/v1/fetch-news`;
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ force }),
          });

          if (res.ok) {
            const json = (await res.json()) as NewsPayload;
            setNewsPayload(json);
            return;
          }
          throw new Error(`fetch-news returned ${res.status}`);
        }
        throw new Error('Supabase URL not configured.');
      } catch (err) {
        // Fallback to direct news_cache table read if Edge Function isn't deployed yet
        const { data: cached } = await supabase
          .from('news_cache')
          .select('payload')
          .eq('id', 'market_pulse')
          .maybeSingle();

        if (cached?.payload) {
          setNewsPayload(cached.payload as NewsPayload);
        } else {
          setNewsError(err instanceof Error ? err.message : 'Unable to fetch market news.');
        }
      } finally {
        setNewsLoading(false);
      }
    },
    [session]
  );

  useEffect(() => {
    if (session) {
      void fetchTrades();
      void fetchDailyLogs();
      // Load cached news silently on startup if present
      void supabase
        .from('news_cache')
        .select('payload')
        .eq('id', 'market_pulse')
        .maybeSingle()
        .then(({ data }) => {
          if (data?.payload) setNewsPayload(data.payload as NewsPayload);
        });
    } else {
      setTrades([]);
      setDailyLogs([]);
      setNewsPayload(null);
      setSelectedTrade(null);
    }
  }, [session, fetchTrades, fetchDailyLogs]);

  // Global Keyboard Shortcuts (ignored inside input, textarea, select)
  useEffect(() => {
    if (!session) return;

    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
        return;
      }

      if (e.key === 'Escape') {
        setCommandOpen(false);
        setCheatSheetOpen(false);
        return;
      }

      if (isTyping) return;

      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        setUploadOpen(true);
      } else if (key === 'p') {
        e.preventDefault();
        setCheatSheetOpen((v) => !v);
      } else if (key === 'j' && filteredTradeIds.length > 0) {
        e.preventDefault();
        setHighlightedTradeId((prev) => {
          if (!prev) return filteredTradeIds[0];
          const idx = filteredTradeIds.indexOf(prev);
          return filteredTradeIds[Math.min(filteredTradeIds.length - 1, idx + 1)] ?? filteredTradeIds[0];
        });
      } else if (key === 'k' && filteredTradeIds.length > 0) {
        e.preventDefault();
        setHighlightedTradeId((prev) => {
          if (!prev) return filteredTradeIds[0];
          const idx = filteredTradeIds.indexOf(prev);
          return filteredTradeIds[Math.max(0, idx - 1)] ?? filteredTradeIds[0];
        });
      } else if (e.key === 'Enter' && highlightedTradeId) {
        const match = trades.find((t) => t.id === highlightedTradeId);
        if (match) {
          e.preventDefault();
          setSelectedTrade(match);
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, filteredTradeIds, highlightedTradeId, trades]);

  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  function handleTradeUpdated(updated: Trade) {
    setTrades((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    if (updated.status === 'loss') {
      startCooldown();
    }
  }

  function handleDailyLogSaved(saved: DailyLog) {
    setDailyLogs((prev) => {
      const idx = prev.findIndex((l) => l.day === saved.day);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [saved, ...prev];
    });
  }

  function handleSelectNav(nav: NavSection) {
    setActiveNav(nav);
    if (nav === 'news') {
      if (!newsPayload && !newsLoading) {
        void fetchNews(false);
      }
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleJumpToHallOfFame() {
    setActiveNav('analytics');
    setAnalyticsTab('galleries');
    setGalleryTab('hall_of_fame');
    requestAnimationFrame(() => {
      document.getElementById('gallery-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  const displayName = useMemo(
    () => resolveUserName(session, customDisplayName),
    [session, customDisplayName]
  );

  const todayKey = toLocalDayKey(new Date());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = toLocalDayKey(yesterdayDate);

  const todayLog = useMemo(
    () => dailyLogs.find((l) => l.day === todayKey) ?? null,
    [dailyLogs, todayKey]
  );

  const yesterdayNote = useMemo(
    () => dailyLogs.find((l) => l.day === yesterdayKey)?.next_day_note ?? null,
    [dailyLogs, yesterdayKey]
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F0F3FA] dark:bg-[#131722] flex items-center justify-center">
        <Loader2 className="h-6 w-6 text-[#089981] animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-[#F0F3FA] dark:bg-[#0F131A] text-[#131722] dark:text-[#D1D4DC]">
      <TopToolbar
        activeNav={activeNav}
        theme={theme}
        blurBalance={blurBalance}
        rOnlyMode={rOnlyMode}
        onChangeTheme={handleChangeTheme}
        onToggleBlurBalance={handleToggleBlurBalance}
        onToggleROnly={handleToggleROnly}
        onOpenRiskCalc={() => setRiskCalcOpen(true)}
        onSignOut={handleSignOut}
      />

      <SidebarNav
        activeNav={activeNav}
        hasCustomGeminiKey={hasCustomGeminiKey}
        userEmail={session.user.email}
        onSelectNav={handleSelectNav}
        onOpenRiskCalc={() => setRiskCalcOpen(true)}
        onOpenCheatSheet={() => setCheatSheetOpen(true)}
        onOpenCommandBar={() => setCommandOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onSignOut={handleSignOut}
      />

      <div className="print-container lg:pl-48 pb-16 lg:pb-0">
        <main className="mx-auto max-w-[1440px] p-4 sm:p-6 space-y-6">
          <CoolingOffBanner
            cooldownUntil={cooldownUntil}
            onReset={startCooldown}
            onDismiss={dismissCooldown}
            onJumpToHallOfFame={handleJumpToHallOfFame}
          />

          {activeNav === 'news' ? (
            <NewsSection
              trades={trades}
              newsPayload={newsPayload}
              loading={newsLoading}
              error={newsError}
              onRefresh={(force) => void fetchNews(Boolean(force))}
            />
          ) : activeNav === 'analytics' ? (
            <AnalyticsPage
              trades={trades}
              feeMode={feeMode}
              blurBalance={blurBalance}
              rOnlyMode={rOnlyMode}
              onSelectTrade={(trade) => setSelectedTrade(trade)}
            />
          ) : activeNav === 'trades' ? (
            <TradesTable
              trades={trades}
              feeMode={feeMode}
              persona={persona}
              blurBalance={blurBalance}
              rOnlyMode={rOnlyMode}
              highlightedTradeId={highlightedTradeId}
              onFilteredIdsChange={setFilteredTradeIds}
              loading={tradesLoading}
              error={tradesError}
              onSelectTrade={(trade) => setSelectedTrade(trade)}
              onRefresh={() => void fetchTrades()}
              onOpenUpload={() => setUploadOpen(true)}
            />
          ) : (
            <>
              <GreetingBar
                displayName={displayName}
                persona={persona}
                feeMode={feeMode}
                trades={trades}
                dailyLogs={dailyLogs}
                yesterdayNote={yesterdayNote}
                syncedRuleVersion={syncedRuleVersion}
                onJumpToAnalytics={() => handleSelectNav('analytics')}
                onJumpToHallOfFame={handleJumpToHallOfFame}
              />

              <ActionHub
                todayLog={todayLog}
                onOpenUpload={() => setUploadOpen(true)}
                onOpenManual={() => setManualOpen(true)}
                onOpenCheckIn={() => {
                  setPreMarketMode('checkin');
                  setPreMarketOpen(true);
                }}
                onOpenOffDay={() => {
                  setPreMarketMode('offday');
                  setPreMarketOpen(true);
                }}
                onOpenShutdown={() => setShutdownOpen(true)}
              />

              <SummaryCards
                trades={trades}
                feeMode={feeMode}
                blurBalance={blurBalance}
                rOnlyMode={rOnlyMode}
                onChangeFeeMode={handleChangeFeeMode}
              />

              <AnalyticsSection
                trades={trades}
                dailyLogs={dailyLogs}
                feeMode={feeMode}
                persona={persona}
                blurBalance={blurBalance}
                rOnlyMode={rOnlyMode}
                activeTab={analyticsTab}
                onChangeTab={setAnalyticsTab}
                galleryTab={galleryTab}
                onChangeGalleryTab={setGalleryTab}
                onChangeFeeMode={handleChangeFeeMode}
                resolvedTheme={resolvedTheme}
                onSelectTrade={(trade) => setSelectedTrade(trade)}
              />

              <TradesTable
                trades={trades}
                feeMode={feeMode}
                persona={persona}
                blurBalance={blurBalance}
                rOnlyMode={rOnlyMode}
                highlightedTradeId={highlightedTradeId}
                onFilteredIdsChange={setFilteredTradeIds}
                loading={tradesLoading}
                error={tradesError}
                onSelectTrade={(trade) => setSelectedTrade(trade)}
                onRefresh={() => void fetchTrades()}
                onOpenUpload={() => setUploadOpen(true)}
              />
            </>
          )}
        </main>

        <footer className="no-print py-4 text-center text-[11px] font-medium tracking-wide text-[#787B86]/70">
          Journal by Biswatrades
        </footer>
      </div>

      <UploadScreenshotModal
        isOpen={uploadOpen}
        accessToken={session.access_token}
        persona={persona}
        todayBias={todayLog?.pre_market_bias}
        recentTrades={trades}
        onClose={() => setUploadOpen(false)}
        onSuccess={() => void fetchTrades()}
        onSavedLoss={startCooldown}
      />

      <ManualTradeModal
        isOpen={manualOpen}
        userId={session.user.id}
        accessToken={session.access_token}
        onClose={() => setManualOpen(false)}
        onSuccess={() => void fetchTrades()}
        onSavedLoss={startCooldown}
      />

      <TradeEditDrawer
        trade={selectedTrade}
        allTrades={trades}
        newsItems={newsPayload?.items ?? []}
        onClose={() => setSelectedTrade(null)}
        onUpdated={(updated) => {
          handleTradeUpdated(updated);
          setSelectedTrade(null);
          setToastMessage('Trade updated');
          window.setTimeout(() => setToastMessage(null), 3000);
        }}
        onDeleted={(deletedId) => {
          setTrades((prev) => prev.filter((t) => t.id !== deletedId));
          setSelectedTrade(null);
          setToastMessage('Trade deleted');
          window.setTimeout(() => setToastMessage(null), 3000);
        }}
      />

      {toastMessage && (
        <div
          role="status"
          className="no-print fixed top-16 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 rounded-lg border border-[#089981]/40 bg-white dark:bg-[#1E222D] px-4 py-2.5 text-xs font-semibold text-[#131722] dark:text-[#D1D4DC] shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-[#089981] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <RiskCalculatorModal
        isOpen={riskCalcOpen}
        trades={trades}
        feeMode={feeMode}
        onClose={() => setRiskCalcOpen(false)}
      />

      <PreMarketModal
        isOpen={preMarketOpen}
        initialMode={preMarketMode}
        userId={session.user.id}
        todayLog={todayLog}
        onClose={() => setPreMarketOpen(false)}
        onSaved={handleDailyLogSaved}
        onDailyRuleSynced={() => setSyncedRuleVersion((v) => v + 1)}
      />

      <ShutdownModal
        isOpen={shutdownOpen}
        userId={session.user.id}
        trades={trades}
        feeMode={feeMode}
        todayLog={todayLog}
        onClose={() => setShutdownOpen(false)}
        onSaved={handleDailyLogSaved}
      />

      <CommandBar
        isOpen={commandOpen}
        trades={trades}
        onClose={() => setCommandOpen(false)}
        onSelectTrade={(trade) => setSelectedTrade(trade)}
        onSelectNav={handleSelectNav}
        onChangeTheme={handleChangeTheme}
        onOpenCheckIn={() => {
          setPreMarketMode('checkin');
          setPreMarketOpen(true);
        }}
        onOpenOffDay={() => {
          setPreMarketMode('offday');
          setPreMarketOpen(true);
        }}
        onOpenShutdown={() => setShutdownOpen(true)}
        onLogTrade={() => setUploadOpen(true)}
      />

      <CheatSheetDrawer
        isOpen={cheatSheetOpen}
        trades={trades}
        feeMode={feeMode}
        onClose={() => setCheatSheetOpen(false)}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onKeyChanged={(hasKey) => setHasCustomGeminiKey(hasKey)}
        onDisplayNameChanged={(name) => setCustomDisplayName(name)}
        onPersonaChanged={(next) => {
          setPersona(next);
          setStoredPersona(next);
        }}
        onReplayTour={() => setOnboardingOpen(true)}
      />

      <OnboardingTour
        isOpen={onboardingOpen}
        onComplete={() => {
          setStoredOnboardingDone(true);
          setOnboardingOpen(false);
        }}
      />
    </div>
  );
}
