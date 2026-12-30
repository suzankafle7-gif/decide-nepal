/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dn: {
          primary: '#526FF0',
          primaryHover: '#3F5CE0',
          soft: '#EEF2FF',
          ink: '#1E293B',
          muted: '#64748B',
          surface: '#F8FAFC',
          border: '#E2E8F0',
          navy: '#1E293B',
          blue: '#526FF0',
          bg: '#F8FAFC',
          darkBg: '#0B1120',
          darkSurface: '#111827',
          darkBorder: '#1E293B',
          darkText: '#F8FAFC',
          darkMuted: '#94A3B8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
