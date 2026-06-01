import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // Ink — controlled via CSS vars, changes with data-theme
        ink: {
          DEFAULT: 'var(--ink)',
          950: 'var(--ink-950)',
          900: 'var(--ink-900)',
          800: 'var(--ink-800)',
          700: 'var(--ink-700)',
          600: 'var(--ink-600)',
        },
        // Brass — controlled via CSS vars
        brass: {
          DEFAULT: 'var(--brass)',
          50: 'var(--brass-50)',
          100: 'var(--brass-100)',
          200: 'var(--brass-200)',
          300: 'var(--brass-300)',
          400: 'var(--brass-400)',
          500: 'var(--brass-500)',
          600: 'var(--brass-600)',
          700: 'var(--brass-700)',
          800: 'var(--brass-800)',
          900: 'var(--brass-900)',
        },
        parchment: {
          DEFAULT: '#353028',
          50: '#faf8f4',
          100: '#f0ebe0',
          200: '#e0d5c0',
          300: '#c8b898',
          400: '#b0a080',
          500: '#908068',
          600: '#706050',
          700: '#504538',
          800: '#3a3228',
          900: '#2a231c',
        },
        vermilion: {
          DEFAULT: '#c4554d',
          light: '#e07068',
          dark: '#a04038',
        },
        viridian: {
          DEFAULT: '#5a9e7e',
          light: '#7cc0a0',
          dark: '#3d7a60',
        },
        // ClawdMate warm-paper palette (for direct use)
        warm: {
          primary: '#e07840',
          'primary-light': '#ee9b6a',
          'primary-lighter': '#f5c9a8',
          bg: '#fbf6f0',
          'bg-paper': '#fef4ee',
          'bg-warm': '#f5ede3',
          ink: '#2c2018',
          'ink-light': '#6a5240',
          'ink-lighter': '#a89080',
          border: '#f5c9a8',
          sage: '#6b9e7a',
          'green-dark': '#3E8A45',
          purple: '#8A7FBB',
        },
      },
      fontFamily: {
        math: ['var(--font-math)', 'var(--font-serif-sc)', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
export default config;
