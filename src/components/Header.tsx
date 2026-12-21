import { useEffect, useState } from 'react';
import { BarChart3, BookOpen, LogOut, Settings, Upload } from 'lucide-react';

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

export function TopToolbar({
  userEmail,
  hasCustomGeminiKey,
  activeNav,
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
    <header className="sticky top-0 z-30 h-12 bg-white border-b border-[#E0E3EB] px-3 sm:px-4 flex items-center justify-between gap-3">
      {/* Left: Brand + Nav Tabs */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-7 w-7 rounded-md border border-[#E0E3EB] bg-[#F8F9FD] flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <line x1="6" y1="4" x2="6" y2="20" stroke="#F23645" strokeWidth="1.75" />
              <rect x="4" y="8" width="4" height="8" rx="0.75" fill="#F23645" />
              <line x1="12" y1="3" x2="12" y2="19" stroke="#089981" strokeWidth="1.75" />
              <rect x="10" y="6" width="4" height="9" rx="0.75" fill="#089981" />
              <line x1="18" y1="5" x2="18" y2="21" stroke="#2962FF" strokeWidth="1.75" />
              <rect x="16" y="9" width="4" height="7" rx="0.75" fill="#2962FF" />
            </svg>
          </div>
          <span className="text-sm font-semibold tracking-tight text-[#131722]">
            Trade Journal
          </span>
        </div>

        <div className="h-5 w-px bg-[#E0E3EB] hidden sm:block" />

        <nav className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSelectNav('journal')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              activeNav === 'journal'
                ? 'bg-[#E3ECFF] text-[#2962FF]'
                : 'text-[#787B86] hover:text-[#131722] hover:bg-[#F8F9FD]'
            }`}
          >
            Journal
          </button>
          <button
            type="button"
            onClick={() => onSelectNav('analytics')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              activeNav === 'analytics'
                ? 'bg-[#E3ECFF] text-[#2962FF]'
                : 'text-[#787B86] hover:text-[#131722] hover:bg-[#F8F9FD]'
            }`}
          >
            Analytics
          </button>
        </nav>
      </div>

      {/* Right: Clock, Email, Actions */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {userEmail && (
          <span className="hidden xl:inline text-xs text-[#787B86] truncate max-w-[180px]">
            {userEmail}
          </span>
        )}

        <div className="hidden md:flex items-center gap-1.5 text-xs text-[#787B86] tabular-nums">
          <span>{dateString}</span>
          <span>·</span>
          <span className="font-medium text-[#131722]">{timeString}</span>
        </div>

        <div className="h-5 w-px bg-[#E0E3EB] hidden md:block" />

        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#2962FF] hover:bg-[#1E53E5] text-white font-medium text-xs px-3 py-1.5 transition-colors"
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Upload Screenshot</span>
          <span className="sm:hidden">Upload</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings"
          className="relative rounded-md p-1.5 text-[#787B86] hover:text-[#131722] hover:bg-[#F8F9FD] border border-transparent hover:border-[#E0E3EB] transition-colors"
        >
          <Settings className="h-4 w-4" />
          {hasCustomGeminiKey && (
            <span
              title="BYOK Gemini key active"
              className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#2962FF]"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onSignOut}
          title="Sign Out"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-[#787B86] hover:text-[#F23645] hover:bg-[#FDECEF] transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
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
}: Omit<NavigationProps, 'userEmail' | 'onSignOut'>) {
  return (
    <aside className="hidden lg:flex fixed left-0 top-12 bottom-0 z-20 w-11 flex-col items-center justify-between bg-white border-r border-[#E0E3EB] py-2.5">
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectNav('journal')}
          title="Journal"
          className={`h-8 w-8 rounded-md flex items-center justify-center transition-colors ${
            activeNav === 'journal'
              ? 'bg-[#E3ECFF] text-[#2962FF]'
              : 'text-[#787B86] hover:text-[#131722] hover:bg-[#F8F9FD]'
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
              ? 'bg-[#E3ECFF] text-[#2962FF]'
              : 'text-[#787B86] hover:text-[#131722] hover:bg-[#F8F9FD]'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
        </button>

        <div className="w-5 h-px bg-[#E0E3EB] my-1" />

        <button
          type="button"
          onClick={onOpenUpload}
          title="Upload Screenshot"
          className="h-8 w-8 rounded-md flex items-center justify-center text-[#2962FF] hover:bg-[#E3ECFF] transition-colors"
        >
          <Upload className="h-4 w-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenSettings}
        title="Settings"
        className="relative h-8 w-8 rounded-md flex items-center justify-center text-[#787B86] hover:text-[#131722] hover:bg-[#F8F9FD] transition-colors"
      >
        <Settings className="h-4 w-4" />
        {hasCustomGeminiKey && (
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#2962FF]" />
        )}
      </button>
    </aside>
  );
}
