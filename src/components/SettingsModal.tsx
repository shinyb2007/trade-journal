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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#131722]/40">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-md bg-white border border-[#E0E3EB] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#E0E3EB] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#2962FF]" />
            <h2 id="settings-modal-title" className="text-sm font-semibold text-[#131722]">
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#787B86] hover:text-[#131722] hover:bg-[#F8F9FD] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="gemini-byok-input"
              className="block text-xs font-medium text-[#131722] mb-1.5"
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
                className="w-full rounded-md border border-[#E0E3EB] bg-white pl-3 pr-10 py-2 text-sm font-mono text-[#131722] placeholder:text-[#787B86]/60 focus:border-[#2962FF] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#787B86] hover:text-[#131722]"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="rounded-md border border-[#E0E3EB] bg-[#F8F9FD] p-3 text-xs text-[#787B86] flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-[#089981] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Your API key is stored <span className="text-[#131722] font-medium">only</span> in
              this browser&apos;s <code className="font-mono text-[#131722]">localStorage</code> and
              is never written to the Supabase database. When set, it is sent in the{' '}
              <code className="font-mono text-[#131722]">x-gemini-key</code> header during
              screenshot analysis.
            </p>
          </div>

          {savedNotice && (
            <p className="text-xs text-[#089981] font-medium">Saved to localStorage.</p>
          )}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleClear}
              disabled={!apiKey}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E0E3EB] bg-white hover:bg-[#FDECEF] hover:text-[#F23645] disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 text-xs font-medium text-[#787B86] transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Key
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[#E0E3EB] bg-white hover:bg-[#F8F9FD] px-3.5 py-1.5 text-xs font-medium text-[#131722] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#2962FF] hover:bg-[#1E53E5] px-4 py-1.5 text-xs font-semibold text-white transition-colors"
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
