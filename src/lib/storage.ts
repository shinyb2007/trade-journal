const GEMINI_KEY_STORAGE_KEY = 'trade_journal_gemini_api_key';
const THEME_STORAGE_KEY = 'trade_journal_theme';
const DISPLAY_NAME_STORAGE_KEY = 'trade_journal_display_name';
const DAILY_RULE_STORAGE_KEY = 'trade_journal_daily_rule';
const CUSTOM_QUOTES_STORAGE_KEY = 'trade_journal_custom_quotes';
const FEE_MODE_STORAGE_KEY = 'trade_journal_fee_mode';

export type ThemePreference = 'light' | 'dark' | 'system';
export type FeeMode = 'gross' | 'net';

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
