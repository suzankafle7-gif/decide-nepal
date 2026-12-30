const STORAGE_KEY = 'dn_ui_prefs';
const THEME_KEY = 'dn_theme';
export const UI_PREFS_CHANGED_EVENT = 'decide:ui-prefs-changed';

export const DEFAULT_UI_PREFS = {
  theme: 'system', // 'light' | 'dark' | 'system'
  contrast: 'standard', // 'standard' | 'high'
  reduced_motion: false,
};

function normalizeTheme(value) {
  if (value === 'light' || value === 'dark' || value === 'system') {
    return value;
  }
  return 'system';
}

export function resolveEffectiveTheme(theme = 'system') {
  if (theme === 'dark') return 'dark';
  if (theme === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function readStoredUiPrefs() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const fallbackTheme = window.localStorage.getItem(THEME_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      theme: normalizeTheme(parsed?.theme || fallbackTheme || DEFAULT_UI_PREFS.theme),
      contrast: parsed?.contrast === 'high' ? 'high' : 'standard',
      reduced_motion: Boolean(parsed?.reduced_motion),
    };
  } catch {
    return { ...DEFAULT_UI_PREFS };
  }
}

export function applyUiPrefs(prefs) {
  const current = readStoredUiPrefs();
  const normalized = {
    theme: normalizeTheme(prefs?.theme ?? current.theme),
    contrast:
      prefs?.contrast !== undefined
        ? prefs.contrast === 'high'
          ? 'high'
          : 'standard'
        : current.contrast,
    reduced_motion:
      prefs?.reduced_motion !== undefined
        ? Boolean(prefs.reduced_motion)
        : current.reduced_motion,
  };

  const effectiveTheme = resolveEffectiveTheme(normalized.theme);
  const isDark = effectiveTheme === 'dark';

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.setAttribute('data-theme', effectiveTheme);
    root.style.colorScheme = effectiveTheme;

    if (normalized.contrast === 'high') {
      root.setAttribute('data-contrast', 'high');
    } else {
      root.removeAttribute('data-contrast');
    }

    if (normalized.reduced_motion) {
      root.setAttribute('data-reduced-motion', 'true');
    } else {
      root.removeAttribute('data-reduced-motion');
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0B1120' : '#526FF0');
    }
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    window.localStorage.setItem(THEME_KEY, normalized.theme);
  } catch {
    // Ignore storage errors (private mode / quota)
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(UI_PREFS_CHANGED_EVENT, { detail: normalized })
    );
  }

  return normalized;
}

export function subscribeSystemThemeChanges() {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const onChange = () => {
    const stored = readStoredUiPrefs();
    if (stored.theme === 'system') {
      applyUiPrefs(stored);
    }
  };
  if (media.addEventListener) {
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }
  media.addListener(onChange);
  return () => media.removeListener(onChange);
}
