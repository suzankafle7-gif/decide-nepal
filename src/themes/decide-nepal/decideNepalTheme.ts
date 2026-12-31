import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

/**
 * Decide Nepal brand theme: neutral base + Electric Blue / Deep Slate palette.
 * Values mirror the --dn-* variables in src/index.css. Tuples are [light, dark].
 * Rebuild after edits: npm run astryx -- theme build src/themes/decide-nepal/decideNepalTheme.ts
 */
export const decideNepalTheme = defineTheme({
  name: 'decide-nepal',
  extends: neutralTheme,
  // App already loads Inter via index.html; keep Astryx text on the same face.
  typography: {
    body: {family: 'Inter', fallbacks: 'ui-sans-serif, system-ui, sans-serif'},
  },
  tokens: {
    '--color-accent': ['#526FF0', '#526FF0'],
    '--color-accent-muted': ['#EEF2FF', '#526FF026'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
    // AA contrast accent text on light (#FFFFFF) and dark (#0B1120 / #111827).
    '--color-text-accent': ['#3F5CE0', '#8FA2F6'],
    '--color-background-body': ['#FFFFFF', '#0B1120'],
    '--color-background-surface': ['#F8FAFC', '#111827'],
    '--color-background-card': ['#FFFFFF', '#111827'],
    '--color-background-popover': ['#FFFFFF', '#111827'],
    '--color-background-muted': ['#F1F5F9', '#1E293B'],
    '--color-text-primary': ['#1E293B', '#F8FAFC'],
    '--color-text-secondary': ['#475569', '#94A3B8'],
    '--color-border': ['#E2E8F0', '#1E293B'],
    '--color-border-control': ['#CBD5E1', '#334155'],
    '--color-border-emphasized': ['#CBD5E1', '#334155'],
  },
  components: {
    card: {
      base: {
        borderRadius: '16px',
      },
    },
    button: {
      base: {
        borderRadius: '12px',
      },
      'variant:primary': {
        ':hover': {
          backgroundColor: '#3F5CE0',
        },
      },
    },
  },
});
