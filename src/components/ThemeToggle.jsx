import { useState, useEffect } from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import {
  applyUiPrefs,
  readStoredUiPrefs,
  resolveEffectiveTheme,
  UI_PREFS_CHANGED_EVENT,
} from '../lib/uiPreferences';

const CYCLE_ORDER = ['light', 'dark', 'system'];

export default function ThemeToggle({
  variant = 'segmented',
  tone = 'header',
  onThemeChange,
}) {
  const [theme, setTheme] = useState(() => readStoredUiPrefs().theme);

  useEffect(() => {
    const handleSync = (e) => {
      if (e?.detail?.theme) {
        setTheme(e.detail.theme);
      } else {
        setTheme(readStoredUiPrefs().theme);
      }
    };
    window.addEventListener(UI_PREFS_CHANGED_EVENT, handleSync);
    return () => window.removeEventListener(UI_PREFS_CHANGED_EVENT, handleSync);
  }, []);

  const selectTheme = (nextTheme) => {
    const updated = applyUiPrefs({ theme: nextTheme });
    setTheme(updated.theme);
    onThemeChange?.(updated);
  };

  if (variant === 'icon') {
    const effective = resolveEffectiveTheme(theme);
    const nextTheme = CYCLE_ORDER[(CYCLE_ORDER.indexOf(theme) + 1) % CYCLE_ORDER.length];
    const label =
      theme === 'system'
        ? `Theme: System (${effective}). Switch to Light`
        : theme === 'dark'
        ? 'Theme: Dark. Switch to System'
        : 'Theme: Light. Switch to Dark';

    const toneClasses =
      tone === 'surface'
        ? 'rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-[#F2F4F8] dark:bg-[#192845] text-[#101F3A] dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#223459]'
        : 'rounded-full text-slate-200 hover:text-white hover:bg-white/10';

    return (
      <button
        type="button"
        onClick={() => selectTheme(nextTheme)}
        aria-label={label}
        title={label}
        className={`h-11 w-11 shrink-0 inline-flex items-center justify-center transition-colors dn-focus-ring ${toneClasses}`}
      >
        {theme === 'system' ? (
          <Monitor className="h-4 w-4" />
        ) : effective === 'dark' ? (
          <Moon className="h-4 w-4" />
        ) : (
          <Sun className="h-4 w-4" />
        )}
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme mode"
      className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F2F4F8] dark:bg-[#0D172B] border border-slate-200/80 dark:border-slate-700/70"
    >
      {[
        { id: 'light', label: 'Light', icon: Sun },
        { id: 'dark', label: 'Dark', icon: Moon },
        { id: 'system', label: 'Auto', icon: Monitor },
      ].map((opt) => {
        const active = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => selectTheme(opt.id)}
            className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all dn-focus-ring ${
              active
                ? 'bg-white dark:bg-[#1B2B4B] text-[#101F3A] dark:text-white shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-600/60'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#101F3A] dark:hover:text-white'
            }`}
          >
            <opt.icon className="h-3.5 w-3.5 shrink-0" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
