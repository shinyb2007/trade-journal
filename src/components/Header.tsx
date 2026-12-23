import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookMarked,
  BookOpen,
  Calculator,
  Eye,
  EyeOff,
  LogOut,
  Monitor,
  Moon,
  MoreHorizontal,
  Newspaper,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import type { ThemePreference } from '../lib/storage';
import { BrandLogo } from './BrandLogo';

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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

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
    <header className="no-print sticky top-0 z-30 w-full h-[52px] bg-[#FFFFFF] dark:bg-[#101217] border-b border-[#E5E7EB] dark:border-[#252932] px-5 sm:px-6 flex items-center justify-between gap-4 transition-colors">
      {/* LEFT — Brand and Context */}
      <div className="flex items-center gap-3 min-w-0">
        <BrandLogo
          wordmarkClassName="text-[14px] font-semibold tracking-[-0.01em] text-[#20232A] dark:text-[#E8EAF0]"
          iconBoxClassName="border-[#E5E7EB] dark:border-[#252932] bg-[#F3F4F6] dark:bg-[#14171D] text-[#20232A] dark:text-[#F1F2F4]"
        />

        <div className="h-4 w-px bg-[#E5E7EB] dark:bg-[#252932] shrink-0 hidden sm:block" />

        <span className="hidden sm:inline text-[13px] font-normal text-[#747B87] dark:text-[#858B96] truncate">
          {NAV_LABELS[activeNav]}
        </span>

        <div className="hidden md:flex items-center gap-1.5 ml-1 shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-[#16A37A] dark:bg-[#18B889]" />
          <span className="text-[11px] font-[450] text-[#747B87] dark:text-[#858B96]">Synced</span>
        </div>
      </div>

      {/* CENTER / RIGHT — Session Information */}
      <div className="hidden lg:flex items-center gap-2 text-[12px] font-[450] tabular-nums shrink-0">
        <span className="text-[#747B87] dark:text-[#858B96]">{dateString}</span>
        <span className="text-[#E5E7EB] dark:text-[#252932]" aria-hidden="true">
          ·
        </span>
        <span className="font-medium text-[#20232A] dark:text-[#E8EAF0] w-[58px] text-center">
          {timeString}
        </span>
      </div>

      {/* FAR RIGHT — Application Controls */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenRiskCalc}
          title="Risk Calculator"
          className="group hidden md:inline-flex h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-[12.5px] font-medium text-[#747B87] dark:text-[#858B96] hover:text-[#20232A] dark:hover:text-[#E8EAF0] hover:bg-[#F3F4F6] dark:hover:bg-[#1A1E26] active:bg-[#EEF0F4] dark:active:bg-[#222834] transition-colors focus:outline-none"
        >
          <Calculator
            className="h-[15px] w-[15px] text-[#747B87] dark:text-[#737B89] group-hover:text-[#20232A] dark:group-hover:text-[#E8EAF0] transition-colors"
            strokeWidth={1.5}
          />
          <span>Risk Calc</span>
        </button>

        <button
          type="button"
          onClick={onToggleBlurBalance}
          title={blurBalance ? 'Show dollar amounts' : 'Hide dollar amounts'}
          className={`group inline-flex h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-[12.5px] font-medium transition-colors focus:outline-none ${
            blurBalance
              ? 'bg-[#EEF0F4] dark:bg-[#222834] text-[#20232A] dark:text-[#E8EAF0]'
              : 'text-[#747B87] dark:text-[#858B96] hover:text-[#20232A] dark:hover:text-[#E8EAF0] hover:bg-[#F3F4F6] dark:hover:bg-[#1A1E26]'
          }`}
        >
          {blurBalance ? (
            <EyeOff
              className="h-[15px] w-[15px] shrink-0 text-[#20232A] dark:text-[#E8EAF0]"
              strokeWidth={1.5}
            />
          ) : (
            <Eye
              className="h-[15px] w-[15px] shrink-0 text-[#747B87] dark:text-[#737B89] group-hover:text-[#20232A] dark:group-hover:text-[#E8EAF0] transition-colors"
              strokeWidth={1.5}
            />
          )}
          <span className="hidden sm:inline">{blurBalance ? 'Show $' : 'Hide $'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleROnly}
          title="Toggle R-Multiple only mode"
          className={`group hidden md:inline-flex h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-[12.5px] font-medium tabular-nums transition-colors focus:outline-none ${
            rOnlyMode
              ? 'bg-[#EEF0F4] dark:bg-[#222834] text-[#20232A] dark:text-[#E8EAF0]'
              : 'text-[#747B87] dark:text-[#858B96] hover:text-[#20232A] dark:hover:text-[#E8EAF0] hover:bg-[#F3F4F6] dark:hover:bg-[#1A1E26]'
          }`}
        >
          <Activity
            className={`h-[15px] w-[15px] shrink-0 transition-colors ${
              rOnlyMode
                ? 'text-[#20232A] dark:text-[#E8EAF0]'
                : 'text-[#747B87] dark:text-[#737B89] group-hover:text-[#20232A] dark:group-hover:text-[#E8EAF0]'
            }`}
            strokeWidth={1.5}
          />
          <span>R-Mode</span>
        </button>

        {/* Grouped Theme & Display Controls */}
        <div
          role="group"
          aria-label="Theme preference"
          className="hidden sm:inline-flex h-8 items-center rounded-[6px] border border-[#E5E7EB] dark:border-[#252932] bg-[#F3F4F6]/60 dark:bg-[#14171D] p-0.5 ml-0.5"
        >
          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            title="Light theme"
            aria-label="Light theme"
            className={`h-6 w-7 inline-flex items-center justify-center rounded-[4px] transition-colors focus:outline-none ${
              theme === 'light'
                ? 'bg-[#FFFFFF] dark:bg-[#222834] text-[#20232A] dark:text-[#E8EAF0]'
                : 'text-[#747B87] dark:text-[#737B89] hover:text-[#20232A] dark:hover:text-[#E8EAF0]'
            }`}
          >
            <Sun className="h-[15px] w-[15px]" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            title="Dark theme"
            aria-label="Dark theme"
            className={`h-6 w-7 inline-flex items-center justify-center rounded-[4px] transition-colors focus:outline-none ${
              theme === 'dark'
                ? 'bg-[#FFFFFF] dark:bg-[#222834] text-[#20232A] dark:text-[#E8EAF0]'
                : 'text-[#747B87] dark:text-[#737B89] hover:text-[#20232A] dark:hover:text-[#E8EAF0]'
            }`}
          >
            <Moon className="h-[15px] w-[15px]" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('system')}
            title="System theme"
            aria-label="System theme"
            className={`h-6 w-7 inline-flex items-center justify-center rounded-[4px] transition-colors focus:outline-none ${
              theme === 'system'
                ? 'bg-[#FFFFFF] dark:bg-[#222834] text-[#20232A] dark:text-[#E8EAF0]'
                : 'text-[#747B87] dark:text-[#737B89] hover:text-[#20232A] dark:hover:text-[#E8EAF0]'
            }`}
          >
            <Monitor className="h-[15px] w-[15px]" strokeWidth={1.5} />
          </button>
        </div>

        <div className="hidden sm:block h-4 w-px bg-[#E5E7EB] dark:bg-[#252932] mx-1 shrink-0" />

        <button
          type="button"
          onClick={onSignOut}
          title="Sign Out"
          className="group hidden sm:inline-flex h-8 items-center gap-1.5 rounded-[6px] px-2 text-[12.5px] font-medium text-[#747B87] dark:text-[#858B96] hover:text-[#20232A] dark:hover:text-[#E8EAF0] hover:bg-[#F3F4F6] dark:hover:bg-[#1A1E26] transition-colors focus:outline-none"
        >
          <LogOut
            className="h-[15px] w-[15px] text-[#747B87] dark:text-[#737B89] group-hover:text-[#20232A] dark:group-hover:text-[#E8EAF0] transition-colors"
            strokeWidth={1.5}
          />
          <span className="hidden xl:inline">Sign Out</span>
        </button>

        {/* Mobile / Tablet Overflow Menu */}
        <div className="relative md:hidden" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="More controls"
            aria-expanded={menuOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[#747B87] dark:text-[#858B96] hover:text-[#20232A] dark:hover:text-[#E8EAF0] hover:bg-[#F3F4F6] dark:hover:bg-[#1A1E26] transition-colors focus:outline-none"
          >
            <MoreHorizontal className="h-4 w-4" strokeWidth={1.5} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-[8px] border border-[#E5E7EB] dark:border-[#252932] bg-[#FFFFFF] dark:bg-[#101217] py-1.5 z-50">
              <div className="sm:hidden px-3 py-1.5 border-b border-[#E5E7EB] dark:border-[#252932] mb-1 flex items-center justify-between text-[11.5px] text-[#747B87] dark:text-[#858B96]">
                <span>{NAV_LABELS[activeNav]}</span>
                <span className="tabular-nums text-[#20232A] dark:text-[#E8EAF0]">
                  {dateString} · {timeString}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  onOpenRiskCalc();
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[#20232A] dark:text-[#E8EAF0] hover:bg-[#F3F4F6] dark:hover:bg-[#1A1E26] flex items-center gap-2.5"
              >
                <Calculator className="h-[15px] w-[15px] text-[#747B87] dark:text-[#737B89]" strokeWidth={1.5} />
                <span>Risk Calculator</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleROnly();
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[#20232A] dark:text-[#E8EAF0] hover:bg-[#F3F4F6] dark:hover:bg-[#1A1E26] flex items-center justify-between"
              >
                <span className="flex items-center gap-2.5">
                  <Activity className="h-[15px] w-[15px] text-[#747B87] dark:text-[#737B89]" strokeWidth={1.5} />
                  <span>R-Mode</span>
                </span>
                {rOnlyMode && (
                  <span className="text-[11px] text-[#20232A] dark:text-[#A5B4FC]">On</span>
                )}
              </button>

              <div className="sm:hidden border-t border-[#E5E7EB] dark:border-[#252932] my-1.5 pt-1.5 px-3">
                <div className="text-[11px] font-medium text-[#747B87] dark:text-[#858B96] mb-1.5">
                  Theme
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(['light', 'dark', 'system'] as ThemePreference[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        onChangeTheme(t);
                        setMenuOpen(false);
                      }}
                      className={`py-1 rounded text-[11.5px] font-medium capitalize border transition-colors ${
                        theme === t
                          ? 'border-[#E5E7EB] dark:border-[#252932] bg-[#EEF0F4] dark:bg-[#222834] text-[#20232A] dark:text-[#E8EAF0]'
                          : 'border-transparent text-[#747B87] dark:text-[#858B96] hover:text-[#20232A] dark:hover:text-[#E8EAF0]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:hidden border-t border-[#E5E7EB] dark:border-[#252932] mt-1.5 pt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[#747B87] dark:text-[#858B96] hover:text-[#20232A] dark:hover:text-[#E8EAF0] hover:bg-[#F3F4F6] dark:hover:bg-[#1A1E26] flex items-center gap-2.5"
                >
                  <LogOut className="h-[15px] w-[15px] text-[#747B87] dark:text-[#737B89]" strokeWidth={1.5} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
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
