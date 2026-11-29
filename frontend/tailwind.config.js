import colors from 'tailwindcss/colors';
import plugin from 'tailwindcss/plugin';

/*
 * Console theme: the operations console (`.surya-console`) uses a unified Architectural Soft-UI
 * (Neumorphism) cool-platinum palette matching the Landing and Auth experience. Tailwind color
 * scales inside `.surya-console` remap via CSS variables so every panel shares the same extruded matte canvas.
 */
const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const ACCENTS = ['emerald', 'green', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'pink', 'rose', 'red', 'orange', 'amber', 'yellow'];

// Architectural Soft UI (Neumorphism) Neutrals: unified matte canvas (950) -> extruded panel (900) -> pressed well (800) -> crisp ink (50).
const CONSOLE_SLATE = {
  950: '#E4EBF5', // unified neumorphic canvas ground
  900: '#E4EBF5', // extruded matte surface matching ground
  800: '#DCE4F1', // pressed / debossed well & nav rail
  700: '#C8D4E5', // soft extruded rim separator
  600: '#64748B',
  500: '#475569',
  400: '#475569',
  300: '#334155',
  200: '#1E293B',
  100: '#0F172A',
  50: '#0F172A', // deep obsidian ink
};

// Accents swap light and dark ends so semantic highlights remain soft, luminous, and high-contrast.
const ACCENT_SWAP = { 50: '950', 100: '900', 200: '800', 300: '800', 400: '700', 500: '600', 600: '500', 700: '400', 800: '200', 900: '100', 950: '50' };

const rgb = (hex) => {
  const value = parseInt(hex.slice(1), 16);
  return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`;
};

const themed = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

const themedColors = { white: themed('white') };
const stockVars = { '--c-white': rgb('#ffffff') };
const consoleVars = { '--c-white': rgb(CONSOLE_SLATE[50]) };
for (const family of ['slate', ...ACCENTS]) {
  themedColors[family] = {};
  for (const shade of SHADES) {
    themedColors[family][shade] = themed(`${family}-${shade}`);
    stockVars[`--c-${family}-${shade}`] = rgb(colors[family][shade]);
    consoleVars[`--c-${family}-${shade}`] = rgb(
      family === 'slate' ? CONSOLE_SLATE[shade] : colors[family][ACCENT_SWAP[shade]],
    );
  }
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ...themedColors,
        brand: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          900: '#14532d',
        },
        heritage: {
          page: 'var(--page-bg, #E4EBF5)',
          card: 'var(--card-bg, #E4EBF5)',
          glow: 'var(--card-glow, #FFFFFF)',
          inner: 'var(--inner-card-bg, #DFE7F2)',
          accent: 'var(--accent, #0891B2)',
          'accent-hover': 'var(--accent-hover, #0E7490)',
          'border-tan': 'var(--border-tan, #C8D4E5)',
          'text-primary': 'var(--text-primary, #0F172A)',
          'text-secondary': 'var(--text-secondary, #475569)',
          badge: 'var(--badge-bg, #DCE4F1)',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Outfit Variable"', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', '"Outfit Variable"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({ ':root': stockVars, '.surya-console': { ...consoleVars, colorScheme: 'light' } });
    }),
  ],
}
