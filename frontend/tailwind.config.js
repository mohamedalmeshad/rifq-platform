/** @type {import('tailwindcss').Config} */
const withOpacity = (variableName) => `rgb(var(${variableName}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', 'Inter', 'Tahoma', 'sans-serif'],
        quran: ['Amiri', '"Amiri Quran"', '"Scheherazade New"', 'serif'],
        mono: ['Inter', 'monospace'],
      },
      colors: {
        // Approved Architectural Heritage Minimalism Semantic Tokens
        canvas: withOpacity('--rifq-canvas'),
        surface: {
          DEFAULT: withOpacity('--rifq-surface'),
          subtle: withOpacity('--rifq-surface-subtle'),
        },
        hairline: {
          DEFAULT: withOpacity('--rifq-hairline'),
          subtle: withOpacity('--rifq-hairline-subtle'),
        },
        brand: {
          DEFAULT: withOpacity('--rifq-brand'),
          hover: withOpacity('--rifq-brand-hover'),
          soft: withOpacity('--rifq-brand-soft'),
          border: withOpacity('--rifq-brand-border'),
        },
        brass: withOpacity('--rifq-brass'),
        ivory: withOpacity('--rifq-ivory'),
        ink: {
          DEFAULT: withOpacity('--rifq-ink'),
          muted: withOpacity('--rifq-ink-muted'),
        },
        'status-success': {
          DEFAULT: withOpacity('--rifq-status-success'),
          bg: withOpacity('--rifq-status-success-bg'),
          border: withOpacity('--rifq-status-success-border'),
        },
        'status-warning': {
          DEFAULT: withOpacity('--rifq-status-warning'),
          bg: withOpacity('--rifq-status-warning-bg'),
          border: withOpacity('--rifq-status-warning-border'),
        },
        'status-danger': {
          DEFAULT: withOpacity('--rifq-status-danger'),
          bg: withOpacity('--rifq-status-danger-bg'),
          border: withOpacity('--rifq-status-danger-border'),
        },
        'status-neutral': {
          DEFAULT: withOpacity('--rifq-status-neutral'),
          bg: withOpacity('--rifq-status-neutral-bg'),
          border: withOpacity('--rifq-status-neutral-border'),
        },

        // Backward-compatible aliases for untouched pages (Batches 2 & 3)
        rifq: {
          canvas: withOpacity('--rifq-canvas'),
          loginCanvas: withOpacity('--rifq-canvas'),
          card: withOpacity('--rifq-surface'),
          border: withOpacity('--rifq-hairline'),
          primary: withOpacity('--rifq-brand'),
          primaryHover: withOpacity('--rifq-brand-hover'),
          primaryDark: withOpacity('--rifq-brand'),
          primaryDeep: withOpacity('--rifq-brand-hover'),
          primarySoft: withOpacity('--rifq-brand-soft'),
          gold: withOpacity('--rifq-brass'),
          goldLight: withOpacity('--rifq-brass'),
          cream: withOpacity('--rifq-status-warning-bg'),
          creamBorder: withOpacity('--rifq-status-warning-border'),
          amberText: withOpacity('--rifq-status-warning'),
          blueSoft: withOpacity('--rifq-brand-soft'),
          blueText: withOpacity('--rifq-brand'),
          roseSoft: withOpacity('--rifq-status-danger-bg'),
          roseText: withOpacity('--rifq-status-danger'),
        },
      },
    },
  },
  plugins: [],
};
