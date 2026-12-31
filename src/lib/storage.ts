const GEMINI_KEY_STORAGE_KEY = 'trade_journal_gemini_api_key';
const THEME_STORAGE_KEY = 'trade_journal_theme';
const DISPLAY_NAME_STORAGE_KEY = 'trade_journal_display_name';
const DAILY_RULE_STORAGE_KEY = 'trade_journal_daily_rule';
const CUSTOM_QUOTES_STORAGE_KEY = 'trade_journal_custom_quotes';
const FEE_MODE_STORAGE_KEY = 'trade_journal_fee_mode';
const COOLDOWN_UNTIL_STORAGE_KEY = 'trade_journal_cooldown_until';
const BLUR_BALANCE_STORAGE_KEY = 'trade_journal_blur_balance';
const R_ONLY_STORAGE_KEY = 'trade_journal_r_only';
const PERSONA_STORAGE_KEY = 'trade_journal_persona';
const TIME_MACHINE_NOTE_KEY = 'trade_journal_time_machine_note';
const MUTED_KEYWORDS_KEY = 'trade_journal_muted_keywords';
const ONBOARDING_DONE_KEY = 'trade_journal_onboarding_done_v1';

export type ThemePreference = 'light' | 'dark' | 'system';
export type FeeMode = 'gross' | 'net';
export type PersonaId = 'zen_monk' | 'strict_coach' | 'brutal_roaster';

export function getStoredGeminiKey(): string {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setStoredGeminiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(GEMINI_KEY_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getStoredTheme(): ThemePreference {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
    return 'system';
  } catch {
    return 'system';
  }
}

export function setStoredTheme(theme: ThemePreference): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function getStoredDisplayName(): string {
  try {
    return localStorage.getItem(DISPLAY_NAME_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setStoredDisplayName(name: string): void {
  try {
    const trimmed = name.trim();
    if (trimmed) {
      localStorage.setItem(DISPLAY_NAME_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(DISPLAY_NAME_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getStoredDailyRule(): string {
  try {
    return localStorage.getItem(DAILY_RULE_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setStoredDailyRule(rule: string): void {
  try {
    const trimmed = rule.trim();
    if (trimmed) {
      localStorage.setItem(DAILY_RULE_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(DAILY_RULE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getStoredCustomQuotes(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_QUOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((q) => String(q).trim()).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

export function setStoredCustomQuotes(quotes: string[]): void {
  try {
    const cleaned = quotes.map((q) => q.trim()).filter(Boolean);
    localStorage.setItem(CUSTOM_QUOTES_STORAGE_KEY, JSON.stringify(cleaned));
  } catch {
    // Ignore storage errors
  }
}

export function getStoredFeeMode(): FeeMode {
  try {
    const v = localStorage.getItem(FEE_MODE_STORAGE_KEY);
    return v === 'net' ? 'net' : 'gross';
  } catch {
    return 'gross';
  }
}

export function setStoredFeeMode(mode: FeeMode): void {
  try {
    localStorage.setItem(FEE_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}

export function getStoredCooldownUntil(): number | null {
  try {
    const raw = localStorage.getItem(COOLDOWN_UNTIL_STORAGE_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > Date.now() ? n : null;
  } catch {
    return null;
  }
}

export function setStoredCooldownUntil(ts: number | null): void {
  try {
    if (ts && Number.isFinite(ts) && ts > Date.now()) {
      localStorage.setItem(COOLDOWN_UNTIL_STORAGE_KEY, String(ts));
    } else {
      localStorage.removeItem(COOLDOWN_UNTIL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getStoredBlurBalance(): boolean {
  try {
    return localStorage.getItem(BLUR_BALANCE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setStoredBlurBalance(val: boolean): void {
  try {
    localStorage.setItem(BLUR_BALANCE_STORAGE_KEY, String(val));
  } catch {
    // Ignore storage errors
  }
}

export function getStoredROnlyMode(): boolean {
  try {
    return localStorage.getItem(R_ONLY_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setStoredROnlyMode(val: boolean): void {
  try {
    localStorage.setItem(R_ONLY_STORAGE_KEY, String(val));
  } catch {
    // Ignore storage errors
  }
}

export function getStoredPersona(): PersonaId {
  try {
    const v = localStorage.getItem(PERSONA_STORAGE_KEY);
    if (v === 'zen_monk' || v === 'strict_coach' || v === 'brutal_roaster') return v;
    return 'strict_coach';
  } catch {
    return 'strict_coach';
  }
}

export function setStoredPersona(persona: PersonaId): void {
  try {
    localStorage.setItem(PERSONA_STORAGE_KEY, persona);
  } catch {
    // Ignore storage errors
  }
}

export function getStoredTimeMachineNote(): string {
  try {
    return localStorage.getItem(TIME_MACHINE_NOTE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setStoredTimeMachineNote(note: string): void {
  try {
    const trimmed = note.trim();
    if (trimmed) {
      localStorage.setItem(TIME_MACHINE_NOTE_KEY, trimmed);
    } else {
      localStorage.removeItem(TIME_MACHINE_NOTE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getStoredMutedKeywords(): string[] {
  try {
    const raw = localStorage.getItem(MUTED_KEYWORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((k) => String(k).trim()).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

export function setStoredMutedKeywords(keywords: string[]): void {
  try {
    const cleaned = keywords.map((k) => k.trim()).filter(Boolean);
    localStorage.setItem(MUTED_KEYWORDS_KEY, JSON.stringify(cleaned));
  } catch {
    // Ignore storage errors
  }
}

export function getStoredOnboardingDone(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_DONE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setStoredOnboardingDone(done: boolean): void {
  try {
    if (done) {
      localStorage.setItem(ONBOARDING_DONE_KEY, 'true');
    } else {
      localStorage.removeItem(ONBOARDING_DONE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

const LOCAL_CHART_PREFIX = 'trade_journal_chart_';

export function getLocalChartImage(tradeId: string): string | null {
  try {
    return localStorage.getItem(`${LOCAL_CHART_PREFIX}${tradeId}`);
  } catch {
    return null;
  }
}

export function setLocalChartImage(tradeId: string, dataUrl: string): void {
  try {
    localStorage.setItem(`${LOCAL_CHART_PREFIX}${tradeId}`, dataUrl);
  } catch {
    // Ignore QuotaExceededError or storage errors
  }
}

export function removeLocalChartImage(tradeId: string): void {
  try {
    localStorage.removeItem(`${LOCAL_CHART_PREFIX}${tradeId}`);
  } catch {
    // Ignore storage errors
  }
}

const DAILY_AI_UPLOAD_KEY = 'trade_journal_daily_ai_uploads';

export function getDailyAiUploadCount(todayKey: string): number {
  try {
    const raw = localStorage.getItem(DAILY_AI_UPLOAD_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { day?: string; count?: number };
    return parsed.day === todayKey && typeof parsed.count === 'number' ? parsed.count : 0;
  } catch {
    return 0;
  }
}

export function incrementDailyAiUploadCount(todayKey: string): void {
  try {
    const current = getDailyAiUploadCount(todayKey);
    localStorage.setItem(
      DAILY_AI_UPLOAD_KEY,
      JSON.stringify({ day: todayKey, count: current + 1 })
    );
  } catch {
    // Ignore storage errors
  }
}
