import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Loader2 } from 'lucide-react';
import { supabase } from './lib/supabase';
import { getStoredGeminiKey } from './lib/storage';
import type { Trade } from './types/trade';
import { AuthScreen } from './components/AuthScreen';
import { Header } from './components/Header';
import { SummaryCards } from './components/SummaryCards';
import { TradesTable } from './components/TradesTable';
import { UploadScreenshotModal } from './components/UploadScreenshotModal';
import { TradeEditDrawer } from './components/TradeEditDrawer';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [trades, setTrades] = useState<Trade[]>([]);
  const [tradesLoading, setTradesLoading] = useState(false);
  const [tradesError, setTradesError] = useState<string | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [hasCustomGeminiKey, setHasCustomGeminiKey] = useState(() => Boolean(getStoredGeminiKey()));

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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-7 w-7 text-emerald-400 animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header
        userEmail={session.user.email}
        hasCustomGeminiKey={hasCustomGeminiKey}
        onOpenUpload={() => setUploadOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onSignOut={handleSignOut}
      />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <SummaryCards trades={trades} />

        <TradesTable
          trades={trades}
          loading={tradesLoading}
          error={tradesError}
          onSelectTrade={(trade) => setSelectedTrade(trade)}
          onRefresh={() => void fetchTrades()}
          onOpenUpload={() => setUploadOpen(true)}
        />
      </main>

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
      />
    </div>
  );
}
