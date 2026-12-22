import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calculator,
  Eye,
  EyeOff,
  LogOut,
  Monitor,
  Moon,
  Newspaper,
  Settings,
  Sun,
} from 'lucide-react';
import type { ThemePreference } from '../lib/storage';

export type NavSection = 'journal' | 'analytics' | 'news';

interface TopToolbarProps {
  activeNav: NavSection;
  theme: ThemePreference;
  blurBalance: boolean;
  rOnlyMode: boolean;
  onChangeTheme: (theme: ThemePreference) => void;
  onToggleBlurBalance: () => void;
  onToggleROnly: () => void;
  onOpenRiskCalc: () => void;
  onSignOut: () => void;
}

const NAV_LABELS: Record<NavSection, string> = {
  journal: 'Journal',
  analytics: 'Analytics',
  news: 'Market News',
};

export function TopToolbar({
  activeNav,
  theme,
  blurBalance,
  rOnlyMode,
  onChangeTheme,
  onToggleBlurBalance,
  onToggleROnly,
  onOpenRiskCalc,
  onSignOut,
}: TopToolbarProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeString = now.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const dateString = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <header className="no-print sticky top-0 z-30 h-12 bg-white dark:bg-[#1E222D] border-b border-[#E0E3EB] dark:border-[#2A2E39] px-4 flex items-center justify-between gap-3">
      {/* Left: Quiet Breadcrumb / Page Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="h-7 w-7 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <line x1="6" y1="4" x2="6" y2="20" stroke="#F23645" strokeWidth="1.75" />
            <rect x="4" y="8" width="4" height="8" rx="0.75" fill="#F23645" />
            <line x1="12" y1="3" x2="12" y2="19" stroke="#089981" strokeWidth="1.75" />
            <rect x="10" y="6" width="4" height="9" rx="0.75" fill="#089981" />
            <line x1="18" y1="5" x2="18" y2="21" stroke="#2962FF" strokeWidth="1.75" />
            <rect x="16" y="9" width="4" height="7" rx="0.75" fill="#2962FF" />
          </svg>
        </div>

        <div className="flex items-center gap-1.5 text-xs sm:text-sm truncate">
          <span className="font-semibold text-[#131722] dark:text-[#D1D4DC]">Trade Journal</span>
          <span className="text-[#787B86]">/</span>
          <span className="font-medium text-[#787B86]">{NAV_LABELS[activeNav]}</span>
        </div>

        <div className="hidden md:flex items-center gap-1.5 ml-2 text-[11px] text-[#787B86]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#089981] dark:bg-[#26A69A]" />
          <span>Synced</span>
        </div>
      </div>

      {/* Right: Live Clock + Compact Utility Icons */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div className="hidden md:flex items-center gap-1.5 text-xs text-[#787B86] tabular-nums mr-1">
          <span>{dateString}</span>
          <span>·</span>
          <span className="font-medium text-[#131722] dark:text-[#D1D4DC]">{timeString}</span>
        </div>

        <div className="h-4 w-px bg-[#E0E3EB] dark:bg-[#2A2E39] hidden md:block" />

        <button
          type="button"
          onClick={onToggleBlurBalance}
          title={blurBalance ? 'Show dollar balances' : 'Blur dollar balances'}
          aria-label="Toggle privacy blur"
          className={`rounded-md border p-1.5 transition-colors ${
            blurBalance
              ? 'border-[#089981] bg-[#E6F5F2] text-[#089981] dark:border-[#26A69A] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
              : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
          }`}
        >
          {blurBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onToggleROnly}
          title={rOnlyMode ? 'Switch to Dollar PnL' : 'R-Multiple Only Mode'}
          aria-label="Toggle R-multiple only mode"
          className={`rounded-md border px-2 py-1 text-xs font-bold tabular-nums transition-colors ${
            rOnlyMode
              ? 'border-[#089981] bg-[#E6F5F2] text-[#089981] dark:border-[#26A69A] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
              : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
          }`}
        >
          R
        </button>

        <button
          type="button"
          onClick={onOpenRiskCalc}
          title="Risk & Position Size Calculator"
          aria-label="Risk Calculator"
          className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] p-1.5 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] transition-colors"
        >
          <Calculator className="h-3.5 w-3.5" />
        </button>

        <div
          role="group"
          aria-label="Theme preference"
          className="inline-flex items-center rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F0F3FA] dark:bg-[#131722] p-0.5"
        >
          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            title="Light theme"
            aria-label="Light theme"
            className={`rounded p-1 transition-colors ${
              theme === 'light'
                ? 'bg-white text-[#131722] shadow-sm dark:bg-[#2A2E39] dark:text-[#D1D4DC]'
                : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            title="Dark theme"
            aria-label="Dark theme"
            className={`rounded p-1 transition-colors ${
              theme === 'dark'
                ? 'bg-white text-[#131722] shadow-sm dark:bg-[#2A2E39] dark:text-[#D1D4DC]'
                : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('system')}
            title="System theme"
            aria-label="System theme"
            className={`rounded p-1 transition-colors ${
              theme === 'system'
                ? 'bg-white text-[#131722] shadow-sm dark:bg-[#2A2E39] dark:text-[#D1D4DC]'
                : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          title="Sign Out"
          aria-label="Sign Out"
          className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] p-1.5 text-[#787B86] hover:text-[#F23645] hover:bg-[#FDECEF] dark:hover:bg-[#F23645]/15 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}

interface SidebarNavProps {
  activeNav: NavSection;
  hasCustomGeminiKey: boolean;
  userEmail?: string;
  onSelectNav: (nav: NavSection) => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof BookOpen }[] = [
  { id: 'journal', label: 'Journal', icon: BookOpen },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'news', label: 'News', icon: Newspaper },
];

export function SidebarNav({
  activeNav,
  hasCustomGeminiKey,
  userEmail,
  onSelectNav,
  onOpenSettings,
  onSignOut,
}: SidebarNavProps) {
  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex fixed left-0 top-12 bottom-0 z-20 w-44 flex-col justify-between bg-white dark:bg-[#1E222D] border-r border-[#E0E3EB] dark:border-[#2A2E39] p-2.5">
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#E3ECFF] text-[#2962FF] dark:bg-[#2962FF]/15 dark:text-[#5B8DEF]'
                    : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Pinned Bottom: Settings + Sign Out */}
        <div className="pt-2 border-t border-[#E0E3EB] dark:border-[#2A2E39] space-y-1">
          {userEmail && (
            <p title={userEmail} className="px-2.5 py-1 text-[11px] text-[#787B86] truncate">
              {userEmail}
            </p>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Settings className="h-4 w-4 shrink-0" />
              <span>Settings</span>
            </span>
            {hasCustomGeminiKey && (
              <span
                title="BYOK Gemini key active"
                className="h-1.5 w-1.5 rounded-full bg-[#089981] dark:bg-[#26A69A]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-[#787B86] hover:text-[#F23645] hover:bg-[#FDECEF] dark:hover:bg-[#F23645]/15 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Bottom Bar */}
      <nav
        aria-label="Mobile navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white dark:bg-[#1E222D] border-t border-[#E0E3EB] dark:border-[#2A2E39] grid grid-cols-4"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectNav(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'text-[#2962FF] dark:text-[#5B8DEF]'
                  : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenSettings}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] transition-colors"
        >
          <Settings className="h-4 w-4" />
          <span>Settings</span>
          {hasCustomGeminiKey && (
            <span className="absolute top-2 right-6 h-1.5 w-1.5 rounded-full bg-[#089981] dark:bg-[#26A69A]" />
          )}
        </button>
      </nav>
    </>
  );
}
