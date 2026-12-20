import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CandlestickChart,
  KeyRound,
  LogOut,
  Play,
  Settings,
  Upload,
} from 'lucide-react';

export type NavSection = 'journal' | 'analytics';

interface NavigationProps {
  userEmail?: string;
  hasCustomGeminiKey: boolean;
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  onOpenUpload: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

function getMarketSessions(now: Date) {
  const utcHour = now.getUTCHours();
  return [
    { code: 'ASIA', active: utcHour >= 0 && utcHour < 9 },
    { code: 'LDN', active: utcHour >= 7 && utcHour < 16 },
    { code: 'NY', active: utcHour >= 13 && utcHour < 22 },
  ];
}

export function SidebarRail({
  hasCustomGeminiKey,
  activeNav,
  onSelectNav,
  onOpenUpload,
  onOpenSettings,
  onSignOut,
}: NavigationProps) {
  return (
    <>
      {/* Desktop Floating Vertical Sidebar Rail */}
      <aside className="hidden lg:flex fixed left-5 top-5 bottom-5 z-30 w-20 flex-col items-center justify-between bento-card rounded-3xl py-5 px-2.5 shadow-2xl shadow-black/50">
        {/* Brand Logo Mark */}
        <div className="flex flex-col items-center gap-5 w-full">
          <div
            title="Trade Journal Terminal"
            className="relative h-11 w-11 rounded-2xl bg-[#C8F135] text-[#0B0D0E] flex items-center justify-center shadow-[0_0_24px_rgba(200,241,53,0.3)]"
          >
            <CandlestickChart className="h-5 w-5 stroke-[2.2]" />
            <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-[#0D0F12] border border-white/15 flex items-center justify-center text-[#C8F135]">
              <Play className="h-2 w-2 fill-current ml-0.5" />
            </span>
          </div>

          {/* Nav Anchors */}
          <nav className="flex flex-col items-center gap-2 w-full">
            <button
              type="button"
              onClick={() => onSelectNav('journal')}
              title="Journal"
              className={`w-full flex flex-col items-center gap-1 rounded-2xl py-2.5 text-[10px] font-semibold transition-all ${
                activeNav === 'journal'
                  ? 'bg-[#C8F135] text-[#0B0D0E] shadow-[0_0_16px_rgba(200,241,53,0.2)]'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>Journal</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectNav('analytics')}
              title="Analytics"
              className={`w-full flex flex-col items-center gap-1 rounded-2xl py-2.5 text-[10px] font-semibold transition-all ${
                activeNav === 'analytics'
                  ? 'bg-[#C8F135] text-[#0B0D0E] shadow-[0_0_16px_rgba(200,241,53,0.2)]'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Analytics</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings"
              className="relative w-full flex flex-col items-center gap-1 rounded-2xl py-2.5 text-[10px] font-semibold text-slate-400 hover:text-slate-100 hover:bg-white/5 transition-all"
            >
              <Settings className="h-4 w-4" />
              <span>Settings</span>
              {hasCustomGeminiKey && (
                <span
                  title="BYOK Gemini key active"
                  className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#C8F135]"
                />
              )}
            </button>
          </nav>
        </div>

        {/* Bottom Quick Upload + Sign Out */}
        <div className="flex flex-col items-center gap-2.5 w-full">
          <button
            type="button"
            onClick={onOpenUpload}
            title="Upload Screenshot"
            className="w-full flex flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-[#C8F135]/50 bg-[#C8F135]/10 hover:bg-[#C8F135]/20 text-[#C8F135] py-3 transition-all shadow-[0_0_20px_rgba(200,241,53,0.12)]"
          >
            <Upload className="h-4 w-4" />
            <span className="text-[10px] font-bold">Scan</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            title="Sign Out"
            className="w-full flex flex-col items-center gap-1 rounded-2xl py-2.5 text-[10px] font-medium text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Exit</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 border-b border-white/10 bg-[#0D0F12]/90 backdrop-blur-md">
        <div className="px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#C8F135] text-[#0B0D0E] flex items-center justify-center">
              <CandlestickChart className="h-5 w-5 stroke-[2.2]" />
            </div>
            <span className="text-sm font-bold tracking-tight text-slate-100">Trade Journal</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C8F135] hover:bg-[#d5f754] text-[#0B0D0E] font-bold text-xs px-3.5 py-2 transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings"
              className="relative rounded-full border border-white/10 bg-[#16191D] p-2 text-slate-300 hover:text-white"
            >
              <Settings className="h-4 w-4" />
              {hasCustomGeminiKey && (
                <KeyRound className="h-2.5 w-2.5 text-[#C8F135] absolute -top-0.5 -right-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onSignOut}
              title="Sign Out"
              className="rounded-full border border-white/10 bg-[#16191D] p-2 text-slate-400 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>
    </>
  );
}

export function TopBentoHeader({
  userEmail,
  onOpenUpload,
}: {
  userEmail?: string;
  onOpenUpload: () => void;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const sessions = getMarketSessions(now);
  const timeString = now.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const dateString = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="bento-card rounded-3xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-50">
            Trading Terminal
          </h1>
          <span className="rounded-full bg-[#C8F135]/15 border border-[#C8F135]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#C8F135]">
            LIVE
          </span>
        </div>
        {userEmail && <p className="text-xs text-slate-400 mt-0.5 truncate">{userEmail}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Market Session Status Dots */}
        <div className="flex items-center gap-2 rounded-2xl bg-[#0D0F12] border border-white/5 px-3 py-1.5">
          {sessions.map((s) => (
            <div key={s.code} className="flex items-center gap-1.5 text-[11px] font-mono">
              <span
                className={`h-2 w-2 rounded-full ${
                  s.active
                    ? 'bg-[#C8F135] shadow-[0_0_8px_rgba(200,241,53,0.8)] animate-pulse'
                    : 'bg-slate-700'
                }`}
              />
              <span className={s.active ? 'text-slate-200 font-semibold' : 'text-slate-500'}>
                {s.code}
              </span>
            </div>
          ))}
        </div>

        {/* Live Digital Clock */}
        <div className="rounded-2xl bg-[#0D0F12] border border-white/5 px-3.5 py-1.5 flex items-center gap-2.5">
          <span className="text-[11px] text-slate-500 hidden md:inline">{dateString}</span>
          <span className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
            {timeString}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenUpload}
          className="hidden sm:inline-flex items-center gap-2 rounded-2xl bg-[#C8F135] hover:bg-[#d5f754] text-[#0B0D0E] font-bold text-xs px-4 py-2.5 transition-all shadow-[0_0_20px_rgba(200,241,53,0.18)]"
        >
          <Upload className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>Upload Screenshot</span>
        </button>
      </div>
    </div>
  );
}
