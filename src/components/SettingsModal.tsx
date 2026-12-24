import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, Sparkles, Trash2, User, X } from 'lucide-react';
import {
  getStoredDisplayName,
  getStoredGeminiKey,
  getStoredPersona,
  setStoredDisplayName,
  setStoredGeminiKey,
  setStoredPersona,
  type PersonaId,
} from '../lib/storage';
import { PERSONAS } from '../lib/personas';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onKeyChanged: (hasKey: boolean) => void;
  onDisplayNameChanged: (name: string) => void;
  onPersonaChanged: (persona: PersonaId) => void;
  onReplayTour: () => void;
}

const PERSONA_IDS: PersonaId[] = ['zen_monk', 'strict_coach', 'brutal_roaster'];

export function SettingsModal({
  isOpen,
  onClose,
  onKeyChanged,
  onDisplayNameChanged,
  onPersonaChanged,
  onReplayTour,
}: SettingsModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [persona, setPersona] = useState<PersonaId>('strict_coach');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDisplayName(getStoredDisplayName());
      setPersona(getStoredPersona());
      setApiKey(getStoredGeminiKey());
      setShowKey(false);
      setSavedNotice(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  function handleSave(e: FormEvent) {
    e.preventDefault();
    setStoredDisplayName(displayName);
    setStoredPersona(persona);
    setStoredGeminiKey(apiKey);
    onDisplayNameChanged(displayName.trim());
    onPersonaChanged(persona);
    onKeyChanged(Boolean(apiKey.trim()));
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#131722]/50 dark:bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-md bg-white dark:bg-[#1E222D] border border-[#E0E3EB] dark:border-[#2A2E39] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#E0E3EB] dark:border-[#2A2E39] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#089981] dark:text-[#26A69A]" />
            <h2 id="settings-modal-title" className="text-sm font-semibold text-[#131722] dark:text-[#D1D4DC]">
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 max-h-[85vh] overflow-y-auto">
          {/* Display Name */}
          <div>
            <label
              htmlFor="display-name-input"
              className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5"
            >
              Display Name (Optional)
            </label>
            <div className="relative">
              <User className="h-4 w-4 text-[#787B86] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="display-name-input"
                type="text"
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Biswajit"
                className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] pl-9 pr-3 py-2 text-sm text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
              />
            </div>
          </div>

          {/* 3-Way Alter Ego Selector */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#089981] dark:text-[#26A69A]" />
              <span>Alter Ego Mode</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {PERSONA_IDS.map((id) => {
                const p = PERSONAS[id];
                const active = persona === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPersona(id)}
                    className={`rounded-md border px-2 py-2 text-center transition-colors ${
                      active
                        ? 'border-[#089981] bg-[#E6F5F2] text-[#089981] dark:border-[#26A69A] dark:bg-[#26A69A]/15 dark:text-[#26A69A]'
                        : 'border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{p.label}</div>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-[#787B86]">{PERSONAS[persona].tagline}</p>
          </div>

          {/* BYOK Gemini API Key */}
          <div>
            <label
              htmlFor="gemini-byok-input"
              className="block text-xs font-medium text-[#131722] dark:text-[#D1D4DC] mb-1.5"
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
                className="w-full rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] pl-3 pr-10 py-2 text-sm font-mono text-[#131722] dark:text-[#D1D4DC] placeholder:text-[#787B86]/60 focus:border-[#089981] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#787B86] hover:text-[#131722] dark:hover:text-[#D1D4DC]"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-[#F8F9FD] dark:bg-[#131722] p-3 text-xs text-[#787B86] flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-[#089981] dark:text-[#26A69A] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Your settings are stored{' '}
              <span className="text-[#131722] dark:text-[#D1D4DC] font-medium">only</span> in this
              browser&apos;s <code className="font-mono text-[#131722] dark:text-[#D1D4DC]">localStorage</code>{' '}
              and are never written to the Supabase database. When set, your API key is sent in the{' '}
              <code className="font-mono text-[#131722] dark:text-[#D1D4DC]">x-gemini-key</code>{' '}
              header during screenshot analysis.
            </p>
          </div>

          {savedNotice && (
            <p className="text-xs text-[#089981] dark:text-[#26A69A] font-medium">
              Saved to localStorage.
            </p>
          )}

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleClear}
                disabled={!apiKey}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] hover:bg-[#FDECEF] dark:hover:bg-[#F23645]/15 hover:text-[#F23645] disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 text-xs font-medium text-[#787B86] transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Key
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReplayTour();
                }}
                className="text-xs font-medium text-[#2962FF] hover:underline"
              >
                Replay Tour
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[#E0E3EB] dark:border-[#2A2E39] bg-white dark:bg-[#131722] hover:bg-[#F8F9FD] dark:hover:bg-[#2A2E39] px-3.5 py-1.5 text-xs font-medium text-[#131722] dark:text-[#D1D4DC] transition-colors"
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
