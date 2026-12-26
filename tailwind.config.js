const fromTheme = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./about.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        webos: {
          dark: '#0f172a',
          surface: '#1e293b',
          border: '#334155',
          accent: '#38bdf8',
          text: '#f8fafc',
          muted: '#94a3b8',
        },
        // Set by the desktop theme: src/features/desktop/themes.ts
        tide: {
          abyss: fromTheme('abyss'),
          deep: fromTheme('deep'),
          bar: fromTheme('bar'),
          line: fromTheme('line'),
          glow: fromTheme('glow'),
          mist: fromTheme('mist'),
          ice: fromTheme('ice'),
        },
        porcelain: fromTheme('porcelain'),
        ink: fromTheme('ink'),
        accent: fromTheme('accent'),
      }
    },
  },
  plugins: [],
}
