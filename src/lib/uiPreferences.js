const STORAGE_KEY = 'dn_ui_prefs';

export const DEFAULT_UI_PREFS = {
  contrast: 'standard', // 'standard' | 'high'
  reduced_motion: false,
};

export function readStoredUiPrefs() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_UI_PREFS };
    const parsed = JSON.parse(raw);
    return {
      contrast: parsed?.contrast === 'high' ? 'high' : 'standard',
      reduced_motion: Boolean(parsed?.reduced_motion),
    };
  } catch {
    return { ...DEFAULT_UI_PREFS };
  }
}

export function applyUiPrefs(prefs) {
  const normalized = {
    contrast: prefs?.contrast === 'high' ? 'high' : 'standard',
    reduced_motion: Boolean(prefs?.reduced_motion),
  };

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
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
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage errors (private mode / quota)
  }

  return normalized;
}
