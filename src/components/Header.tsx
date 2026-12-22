import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  LogOut,
  Monitor,
  Moon,
  Settings,
  Sun,
  Upload,
} from 'lucide-react';
import type { ThemePreference } from '../lib/storage';

export type NavSection = 'journal' | 'analytics';

interface NavigationProps {
  userEmail?: string;
  hasCustomGeminiKey: boolean;
  activeNav: NavSection;
  theme: ThemePreference;
  onChangeTheme: (theme: ThemePreference) => void;
  onSelectNav: (nav: NavSection) => void;
  onOpenUpload: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

export function TopToolbar({
  hasCustomGeminiKey,
  activeNav,
  theme,
  onChangeTheme,
  onSelectNav,
  onOpenUpload,
  onOpenSettings,
  onSignOut,
}: NavigationProps) {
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
    <header className="sticky top-0 z-30 h-12 bg-white dark:bg-[#1E222D] border-b border-[#E0E3EB] dark:border-[#2A2E39] px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3">
      {/* Left: Brand + Nav Tabs */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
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

        <div className="h-5 w-px bg-[#E0E3EB] dark:bg-[#2A2E39] hidden sm:block" />

        <nav className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSelectNav('journal')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              activeNav === 'journal'
                ? 'bg-[#089981]/10 text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
            }`}
          >
            Journal
          </button>
          <button
            type="button"
            onClick={() => onSelectNav('analytics')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              activeNav === 'analytics'
                ? 'bg-[#089981]/10 text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
            }`}
          >
            Analytics
          </button>
        </nav>

        {/* Subtle Live Status Dot */}
        <div className="hidden xl:flex items-center gap-1.5 ml-1 text-[11px] text-[#787B86]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#089981] dark:bg-[#10B981]" />
          <span>Journal Synced</span>
        </div>
      </div>

      {/* Right: Clock, Upload, Theme Switcher, Settings, Sign Out */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div className="hidden md:flex items-center gap-1.5 text-xs text-[#787B86] tabular-nums mr-1">
          <span>{dateString}</span>
          <span>·</span>
          <span className="font-medium text-[#131722] dark:text-[#D1D4DC]">{timeString}</span>
        </div>

        <div className="h-5 w-px bg-[#E0E3EB] dark:bg-[#2A2E39] hidden md:block" />

        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#2962FF] hover:bg-[#1E53E5] text-white font-medium text-xs px-2.5 sm:px-3 py-1.5 transition-colors"
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Upload Screenshot</span>
          <span className="sm:hidden">Upload</span>
        </button>

        {/* 3-Way Theme Switcher (Light / Dark / System) */}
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
          onClick={onOpenSettings}
          title="Settings"
          className="relative rounded-md p-1.5 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] border border-transparent hover:border-[#E0E3EB] dark:hover:border-[#2A2E39] transition-colors"
        >
          <Settings className="h-4 w-4" />
          {hasCustomGeminiKey && (
            <span
              title="BYOK Gemini key active"
              className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#089981] dark:bg-[#26A69A]"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onSignOut}
          title="Sign Out"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-[#787B86] hover:text-[#F23645] hover:bg-[#FDECEF] dark:hover:bg-[#F23645]/15 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}

export function LeftIconRail({
  hasCustomGeminiKey,
  activeNav,
  onSelectNav,
  onOpenUpload,
  onOpenSettings,
}: Pick<
  NavigationProps,
  'hasCustomGeminiKey' | 'activeNav' | 'onSelectNav' | 'onOpenUpload' | 'onOpenSettings'
>) {
  return (
    <aside className="hidden lg:flex fixed left-0 top-12 bottom-0 z-20 w-11 flex-col items-center justify-between bg-white dark:bg-[#1E222D] border-r border-[#E0E3EB] dark:border-[#2A2E39] py-2.5">
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectNav('journal')}
          title="Journal"
          className={`h-8 w-8 rounded-md flex items-center justify-center transition-colors ${
            activeNav === 'journal'
              ? 'bg-[#089981]/10 text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
              : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
          }`}
        >
          <BookOpen className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onSelectNav('analytics')}
          title="Analytics"
          className={`h-8 w-8 rounded-md flex items-center justify-center transition-colors ${
            activeNav === 'analytics'
              ? 'bg-[#089981]/10 text-[#089981] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
              : 'text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39]'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
        </button>

        <div className="w-5 h-px bg-[#E0E3EB] dark:bg-[#2A2E39] my-1" />

        <button
          type="button"
          onClick={onOpenUpload}
          title="Upload Screenshot"
          className="h-8 w-8 rounded-md flex items-center justify-center text-[#2962FF] hover:bg-[#E3ECFF] dark:hover:bg-[#2962FF]/15 transition-colors"
        >
          <Upload className="h-4 w-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenSettings}
        title="Settings"
        className="relative h-8 w-8 rounded-md flex items-center justify-center text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
      >
        <Settings className="h-4 w-4" />
        {hasCustomGeminiKey && (
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#089981] dark:bg-[#26A69A]" />
        )}
      </button>
    </aside>
  );
}
