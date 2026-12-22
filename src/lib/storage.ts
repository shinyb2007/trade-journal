const GEMINI_KEY_STORAGE_KEY = 'trade_journal_gemini_api_key';
const THEME_STORAGE_KEY = 'trade_journal_theme';
const DISPLAY_NAME_STORAGE_KEY = 'trade_journal_display_name';

export type ThemePreference = 'light' | 'dark' | 'system';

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
    // Ignore storage errors (e.g. private mode restrictions)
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
