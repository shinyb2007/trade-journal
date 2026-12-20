import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, Trash2, X } from 'lucide-react';
import { getStoredGeminiKey, setStoredGeminiKey } from '../lib/storage';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onKeyChanged: (hasKey: boolean) => void;
}

export function SettingsModal({ isOpen, onClose, onKeyChanged }: SettingsModalProps) {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setApiKey(getStoredGeminiKey());
      setShowKey(false);
      setSavedNotice(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  function handleSave(e: FormEvent) {
    e.preventDefault();
    setStoredGeminiKey(apiKey);
    const hasKey = Boolean(apiKey.trim());
    onKeyChanged(hasKey);
    setSavedNotice(true);
    setTimeout(() => {
      onClose();
    }, 350);
  }

  function handleClear() {
    setApiKey('');
    setStoredGeminiKey('');
    onKeyChanged(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-md bento-card rounded-3xl shadow-2xl shadow-black/70 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-[#C8F135]/15 border border-[#C8F135]/30 flex items-center justify-center text-[#C8F135]">
              <KeyRound className="h-4 w-4" />
            </div>
            <h2 id="settings-modal-title" className="text-base font-bold text-slate-100">
              Terminal Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:text-slate-100 hover:bg-white/5 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          <div>
            <label
              htmlFor="gemini-byok-input"
              className="block text-xs font-semibold text-slate-200 mb-2"
            >
              Bring Your Own Gemini API Key (Optional)
            </label>
            <div className="relative">
              <input
                id="gemini-byok-input"
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIza..."
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-2xl border border-white/10 bg-[#0D0F12] pl-4 pr-11 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:border-[#C8F135]/70 focus:outline-none focus:ring-2 focus:ring-[#C8F135]/20"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-200"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/5 bg-[#0D0F12] p-4 text-xs text-slate-400 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#C8F135] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Your API key is stored <span className="text-slate-200 font-semibold">only</span> in
              this browser&apos;s <code className="font-mono text-slate-300">localStorage</code> and
              is never written to the Supabase database. When set, it is sent in the{' '}
              <code className="font-mono text-slate-300">x-gemini-key</code> header during
              screenshot analysis.
            </p>
          </div>

          {savedNotice && (
            <p className="text-xs text-[#C8F135] font-semibold">Saved to localStorage.</p>
          )}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleClear}
              disabled={!apiKey}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0D0F12] hover:bg-rose-500/10 disabled:opacity-40 disabled:cursor-not-allowed px-3.5 py-2 text-xs font-semibold text-rose-300 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Key
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-white/10 bg-[#0D0F12] hover:bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#C8F135] hover:bg-[#d5f754] px-5 py-2 text-sm font-bold text-[#0B0D0E] transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
