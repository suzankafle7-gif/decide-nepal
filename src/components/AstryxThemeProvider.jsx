import { useEffect, useState } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { themes, defaultThemeSlug } from '../astryx-themes';
import {
  UI_PREFS_CHANGED_EVENT,
  readStoredUiPrefs,
  resolveEffectiveTheme,
} from '../lib/uiPreferences';

function currentMode() {
  return resolveEffectiveTheme(readStoredUiPrefs().theme);
}

/**
 * Wraps the app in the Astryx <Theme>. The Light/Dark/System choice stays owned by
 * src/lib/uiPreferences.js; this only mirrors the resolved mode into Astryx.
 */
export default function AstryxThemeProvider({ children }) {
  const [mode, setMode] = useState(currentMode);

  useEffect(() => {
    const sync = () => setMode(currentMode());
    window.addEventListener(UI_PREFS_CHANGED_EVENT, sync);
    return () => window.removeEventListener(UI_PREFS_CHANGED_EVENT, sync);
  }, []);

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={mode}>
      {children}
    </Theme>
  );
}
