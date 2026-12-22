import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Loader2 } from 'lucide-react';
import { supabase } from './lib/supabase';
import {
  getStoredDisplayName,
  getStoredGeminiKey,
  getStoredTheme,
  setStoredTheme,
  type ThemePreference,
} from './lib/storage';
import type { Trade } from './types/trade';
import { AuthScreen } from './components/AuthScreen';
import { LeftIconRail, TopToolbar, type NavSection } from './components/Header';
import { GreetingBar } from './components/GreetingBar';
import { SummaryCards } from './components/SummaryCards';
import { AnalyticsSection } from './components/AnalyticsSection';
import { TradesTable } from './components/TradesTable';
import { UploadScreenshotModal } from './components/UploadScreenshotModal';
import { TradeEditDrawer } from './components/TradeEditDrawer';
import { SettingsModal } from './components/SettingsModal';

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

  const [activeNav, setActiveNav] = useState<NavSection>('journal');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [hasCustomGeminiKey, setHasCustomGeminiKey] = useState(() => Boolean(getStoredGeminiKey()));
  const [customDisplayName, setCustomDisplayName] = useState(() => getStoredDisplayName());

  const [theme, setTheme] = useState<ThemePreference>(() => getStoredTheme());
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  // Listen to OS color-scheme changes for `system` mode
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    setSystemPrefersDark(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme;

  // Apply `dark` class to <html>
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

  useEffect(() => {
    if (session) {
      void fetchTrades();
    } else {
      setTrades([]);
      setSelectedTrade(null);
    }
  }, [session, fetchTrades]);

  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  function handleTradeUpdated(updated: Trade) {
    setTrades((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  function handleSelectNav(nav: NavSection) {
    setActiveNav(nav);
    const targetId = nav === 'analytics' ? 'analytics-section' : 'journal-section';
    document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const displayName = useMemo(
    () => resolveUserName(session, customDisplayName),
    [session, customDisplayName]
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
    <div className="min-h-screen bg-[#F0F3FA] dark:bg-[#131722] text-[#131722] dark:text-[#D1D4DC]">
      <TopToolbar
        userEmail={session.user.email}
        hasCustomGeminiKey={hasCustomGeminiKey}
        activeNav={activeNav}
        theme={theme}
        onChangeTheme={handleChangeTheme}
        onSelectNav={handleSelectNav}
        onOpenUpload={() => setUploadOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onSignOut={handleSignOut}
      />

      <LeftIconRail
        hasCustomGeminiKey={hasCustomGeminiKey}
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        onOpenUpload={() => setUploadOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="lg:pl-11">
        <main className="mx-auto max-w-[1440px] p-3 sm:p-4 space-y-3">
          <GreetingBar
            displayName={displayName}
            trades={trades}
            onJumpToAnalytics={() => handleSelectNav('analytics')}
          />

          <SummaryCards trades={trades} />

          <AnalyticsSection
            trades={trades}
            resolvedTheme={resolvedTheme}
            onSelectTrade={(trade) => setSelectedTrade(trade)}
          />

          <TradesTable
            trades={trades}
            loading={tradesLoading}
            error={tradesError}
            onSelectTrade={(trade) => setSelectedTrade(trade)}
            onRefresh={() => void fetchTrades()}
            onOpenUpload={() => setUploadOpen(true)}
          />
        </main>
      </div>

      <UploadScreenshotModal
        isOpen={uploadOpen}
        accessToken={session.access_token}
        onClose={() => setUploadOpen(false)}
        onSuccess={() => void fetchTrades()}
      />

      <TradeEditDrawer
        trade={selectedTrade}
        onClose={() => setSelectedTrade(null)}
        onUpdated={handleTradeUpdated}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onKeyChanged={(hasKey) => setHasCustomGeminiKey(hasKey)}
        onDisplayNameChanged={(name) => setCustomDisplayName(name)}
      />
    </div>
  );
}
