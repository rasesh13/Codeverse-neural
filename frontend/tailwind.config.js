import colors from 'tailwindcss/colors';
import plugin from 'tailwindcss/plugin';

/*
 * Console theme: the operations console (`.surya-console`) uses an alabaster Claymorphic light
 * palette unified with the landing and auth experience. Tailwind color scales inside
 * `.surya-console` remap automatically via CSS variables so every console page stays cohesive.
 */
const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const ACCENTS = ['emerald', 'green', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'pink', 'rose', 'red', 'orange', 'amber', 'yellow'];

// Sculptural Claymorphism Neutrals: canvas (950) -> card ivory (900) -> recessed well (800) -> ink (50).
const CONSOLE_SLATE = {
  950: '#EDF2F8', // sculpted clay canvas
  900: '#FFFFFF', // raised ivory clay surface
  800: '#E3EBF5', // debossed clay well & nav rail
  700: '#CFDCEB', // soft clay rim
  600: '#64748B',
  500: '#475569',
  400: '#475569',
  300: '#334155',
  200: '#1E293B',
  100: '#0F172A',
  50: '#0B1220', // deep architectural ink
};

// Accents swap light and dark ends so tinted panels stay light and text stays legible on cream.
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
          page: 'var(--page-bg, #0B1220)',
          card: 'var(--card-bg, #F5EBD7)',
          glow: 'var(--card-glow, #E6D3A8)',
          inner: 'var(--inner-card-bg, #FDFBF7)',
          accent: 'var(--accent, #7A5A3A)',
          'accent-hover': 'var(--accent-hover, #654A2E)',
          'border-tan': 'var(--border-tan, #B89B77)',
          'text-primary': 'var(--text-primary, #111827)',
          'text-secondary': 'var(--text-secondary, #4B5563)',
          badge: 'var(--badge-bg, #E8DCC4)',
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
