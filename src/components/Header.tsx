import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  Calculator,
  Eye,
  EyeOff,
  LogOut,
  Monitor,
  Moon,
  Newspaper,
  Search,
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
    <header className="no-print sticky top-0 z-30 h-12 bg-white dark:bg-[#161B22] border-b border-[#E0E3EB] dark:border-[#2A2E39] px-4 flex items-center justify-between gap-3">
      {/* Left: Quiet Breadcrumb / Page Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="h-7 w-7 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#0F131A] flex items-center justify-center shrink-0">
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
          <span className="text-[#6A6D78] dark:text-[#868993]">/</span>
          <span className="font-medium text-[#6A6D78] dark:text-[#868993]">
            {NAV_LABELS[activeNav]}
          </span>
        </div>

        <div className="hidden md:flex items-center gap-1.5 ml-2 text-[11px] text-[#6A6D78] dark:text-[#868993]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#089981]" />
          <span>Synced</span>
        </div>
      </div>

      {/* Right: Live Clock + Properly Labeled Utility Controls */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        <div className="hidden xl:flex items-center gap-1.5 text-xs text-[#6A6D78] dark:text-[#868993] tabular-nums">
          <span>{dateString}</span>
          <span>·</span>
          <span className="font-medium text-[#131722] dark:text-[#D1D4DC]">{timeString}</span>
        </div>

        <div className="h-4 w-px bg-[#E0E3EB] dark:bg-[#2A2E39] hidden xl:block" />

        <button
          type="button"
          onClick={onOpenRiskCalc}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#0F131A] hover:bg-[#F8F9FD] dark:hover:bg-[#1E222D] px-2.5 py-1 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] transition-colors"
        >
          <Calculator className="h-3.5 w-3.5 text-[#6A6D78] dark:text-[#868993]" />
          <span>Risk Calc</span>
        </button>

        <button
          type="button"
          onClick={onToggleBlurBalance}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
            blurBalance
              ? 'border-[#089981] bg-[#089981]/10 text-[#089981]'
              : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#0F131A] text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
          }`}
        >
          {blurBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{blurBalance ? 'Show $' : 'Hide $'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleROnly}
          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
            rOnlyMode
              ? 'border-[#089981] bg-[#089981]/10 text-[#089981]'
              : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#0F131A] text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
          }`}
        >
          <span>R-Mode</span>
        </button>

        <div
          role="group"
          aria-label="Theme preference"
          className="inline-flex items-center rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F0F3FA] dark:bg-[#0F131A] p-0.5"
        >
          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            title="Light theme"
            aria-label="Light theme"
            className={`rounded px-1.5 py-1 transition-colors ${
              theme === 'light'
                ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC] border border-[#E0E3EB] dark:border-transparent'
                : 'text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            title="Dark theme"
            aria-label="Dark theme"
            className={`rounded px-1.5 py-1 transition-colors ${
              theme === 'dark'
                ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC] border border-[#E0E3EB] dark:border-transparent'
                : 'text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('system')}
            title="System theme"
            aria-label="System theme"
            className={`rounded px-1.5 py-1 transition-colors ${
              theme === 'system'
                ? 'bg-white dark:bg-[#2A2E39] text-[#131722] dark:text-[#D1D4DC] border border-[#E0E3EB] dark:border-transparent'
                : 'text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          title="Sign Out"
          className="inline-flex items-center gap-1 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#0F131A] px-2 py-1 text-xs font-medium text-[#6A6D78] dark:text-[#868993] hover:text-[#F23645] hover:bg-[#FDECEF] dark:hover:bg-[#F23645]/10 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Sign Out</span>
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
  onOpenRiskCalc: () => void;
  onOpenCheatSheet: () => void;
  onOpenCommandBar: () => void;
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
  onOpenRiskCalc,
  onOpenCheatSheet,
  onOpenCommandBar,
  onOpenSettings,
  onSignOut,
}: SidebarNavProps) {
  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex fixed left-0 top-12 bottom-0 z-20 w-48 flex-col justify-between bg-white dark:bg-[#161B22] border-r border-[#E0E3EB] dark:border-[#2A2E39] p-3">
        <div className="space-y-5">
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
                      ? 'bg-[#2962FF] text-white'
                      : 'text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#1E222D]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* TOOLS Group */}
          <div className="pt-3 border-t border-[#E0E3EB] dark:border-[#2A2E39] space-y-1">
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#6A6D78] dark:text-[#868993]">
              Tools
            </div>

            <button
              type="button"
              onClick={onOpenRiskCalc}
              className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#1E222D] transition-colors"
            >
              <Calculator className="h-4 w-4 shrink-0" />
              <span>Risk Calculator</span>
            </button>

            <button
              type="button"
              onClick={onOpenCheatSheet}
              className="w-full flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#1E222D] transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <BookMarked className="h-4 w-4 shrink-0" />
                <span>Setup Cheat Sheet</span>
              </span>
              <span className="text-[10px] font-mono opacity-70">P</span>
            </button>

            <button
              type="button"
              onClick={onOpenCommandBar}
              className="w-full flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#1E222D] transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Search className="h-4 w-4 shrink-0" />
                <span>Command Search</span>
              </span>
              <span className="text-[10px] font-mono opacity-70">⌘K</span>
            </button>
          </div>
        </div>

        {/* Pinned Bottom: Settings + Sign Out */}
        <div className="pt-2 border-t border-[#E0E3EB] dark:border-[#2A2E39] space-y-1">
          {userEmail && (
            <p title={userEmail} className="px-2.5 py-1 text-[11px] text-[#6A6D78] dark:text-[#868993] truncate">
              {userEmail}
            </p>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium text-[#6A6D78] dark:text-[#868993] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#1E222D] transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Settings className="h-4 w-4 shrink-0" />
              <span>Settings</span>
            </span>
            {hasCustomGeminiKey && (
              <span
                title="BYOK Gemini key active"
                className="h-1.5 w-1.5 rounded-full bg-[#089981]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-[#6A6D78] dark:text-[#868993] hover:text-[#F23645] hover:bg-[#FDECEF] dark:hover:bg-[#F23645]/10 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Bottom Bar */}
      <nav
        aria-label="Mobile navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white dark:bg-[#161B22] border-t border-[#E0E3EB] dark:border-[#2A2E39] grid grid-cols-5"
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
                  ? 'text-[#2962FF]'
                  : 'text-[#6A6D78] dark:text-[#868993]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenRiskCalc}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#6A6D78] dark:text-[#868993]"
        >
          <Calculator className="h-4 w-4" />
          <span>Risk Calc</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#6A6D78] dark:text-[#868993]"
        >
          <Settings className="h-4 w-4" />
          <span>Settings</span>
          {hasCustomGeminiKey && (
            <span className="absolute top-2 right-4 h-1.5 w-1.5 rounded-full bg-[#089981]" />
          )}
        </button>
      </nav>
    </>
  );
}
