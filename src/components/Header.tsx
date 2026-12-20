import { CandlestickChart, KeyRound, LogOut, Settings, Upload } from 'lucide-react';

interface HeaderProps {
  userEmail?: string;
  hasCustomGeminiKey: boolean;
  onOpenUpload: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

export function Header({
  userEmail,
  hasCustomGeminiKey,
  onOpenUpload,
  onOpenSettings,
  onSignOut,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <CandlestickChart className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-semibold tracking-tight text-slate-100 truncate">
              Trade Journal
            </h1>
            {userEmail && (
              <p className="text-xs text-slate-400 truncate hidden sm:block">{userEmail}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm px-3.5 py-2 transition-colors shadow-sm shadow-emerald-500/10"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Screenshot</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-200 text-sm px-3 py-2 transition-colors"
          >
            <Settings className="h-4 w-4 text-slate-400" />
            <span className="hidden sm:inline">Settings</span>
            {hasCustomGeminiKey && (
              <span
                title="BYOK Gemini key active"
                className="inline-flex items-center text-emerald-400"
              >
                <KeyRound className="h-3.5 w-3.5" />
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            title="Sign Out"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-slate-100 text-sm px-3 py-2 transition-colors"
          >
            <LogOut className="h-4 w-4 text-slate-400" />
            <span className="hidden md:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
