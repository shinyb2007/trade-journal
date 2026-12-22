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
  Plus,
  Settings,
  Sun,
} from 'lucide-react';
import type { ThemePreference } from '../lib/storage';

export type NavSection = 'journal' | 'analytics' | 'news';

interface TopToolbarProps {
  theme: ThemePreference;
  blurBalance: boolean;
  rOnlyMode: boolean;
  onChangeTheme: (theme: ThemePreference) => void;
  onToggleBlurBalance: () => void;
  onToggleROnly: () => void;
  onOpenRiskCalc: () => void;
  onLogTrade: () => void;
}

export function TopToolbar({
  theme,
  blurBalance,
  rOnlyMode,
  onChangeTheme,
  onToggleBlurBalance,
  onToggleROnly,
  onOpenRiskCalc,
  onLogTrade,
}: TopToolbarProps) {
  return (
    <header className="no-print sticky top-0 z-30 h-12 bg-white dark:bg-[#1E222D] border-b border-[#E0E3EB] dark:border-[#2A2E39] px-3 sm:px-4 flex items-center justify-between gap-3">
      {/* Left: Brand + Synced indicator */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-7 w-7 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <line x1="6" y1="4" x2="6" y2="20" stroke="#F23645" strokeWidth="1.75" />
              <rect x="4" y="8" width="4" height="8" rx="0.75" fill="#F23645" />
              <line x1="12" y1="3" x2="12" y2="19" stroke="#089981" strokeWidth="1.75" />
              <rect x="10" y="6" width="4" height="9" rx="0.75" fill="#089981" />
              <line x1="18" y1="5" x2="18" y2="21" stroke="#2962FF" strokeWidth="1.75" />
              <rect x="16" y="9" width="4" height="7" rx="0.75" fill="#2962FF" />
            </svg>
          </div>
          <span className="text-sm font-semibold tracking-tight text-[#131722] dark:text-[#D1D4DC]">
            Trade Journal
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#787B86]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#089981] dark:bg-[#10B981]" />
          <span>Journal Synced</span>
        </div>
      </div>

      {/* Right: Privacy Eye, R-Only, Calculator, Theme Switcher, "+ Log Trade" */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onToggleBlurBalance}
          title={blurBalance ? 'Show dollar balances' : 'Blur dollar balances'}
          aria-label="Toggle privacy blur"
          className={`rounded-md border p-1.5 transition-colors ${
            blurBalance
              ? 'border-[#089981] bg-[#E6F5F2] text-[#089981] dark:border-[#26A69A] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
              : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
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
              : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
          }`}
        >
          R
        </button>

        <button
          type="button"
          onClick={onOpenRiskCalc}
          title="Risk & Position Size Calculator"
          aria-label="Risk Calculator"
          className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] p-1.5 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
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
          onClick={onLogTrade}
          className="inline-flex items-center gap-1 rounded-md bg-[#2962FF] hover:bg-[#1E53E5] text-white font-semibold text-xs px-3 py-1.5 transition-colors"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>Log Trade</span>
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
                    ? 'bg-[#089981]/10 text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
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
            <p
              title={userEmail}
              className="px-2.5 py-1 text-[11px] text-[#787B86] truncate"
            >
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
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white dark:bg-[#1E222D] border-t border-[#E0E3EB] dark:border-[#2A2E39] grid grid-cols-5"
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
                  ? 'text-[#089981] dark:text-[#26A69A]'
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
            <span className="absolute top-2 right-5 h-1.5 w-1.5 rounded-full bg-[#089981] dark:bg-[#26A69A]" />
          )}
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#787B86] hover:text-[#F23645] transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </nav>
    </>
  );
}
