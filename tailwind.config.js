/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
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
        // Taken from the menu bar, the dragon wallpaper and the dock tiles
        tide: {
          abyss: '#041019',
          deep: '#071c29',
          bar: '#0b3349',
          line: '#1d5570',
          glow: '#43b3cf',
          mist: '#93bdca',
          ice: '#d3f1f7',
        },
        porcelain: '#e8eee4',
        ink: '#15202b',
      }
    },
  },
  plugins: [],
}
