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
        // Science-instrument palette
        ink: {
          DEFAULT: '#0c0c1a',
          950: '#08081a',
          900: '#0f0f24',
          800: '#161630',
          700: '#1e1e3e',
          600: '#28284c',
        },
        brass: {
          DEFAULT: '#c9a96e',
          50: '#faf5eb',
          100: '#f0e4cc',
          200: '#e0cc9a',
          300: '#d4b87a',
          400: '#c9a96e',
          500: '#b8944f',
          600: '#a0783d',
          700: '#845f32',
          800: '#6b4c2c',
          900: '#554028',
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
