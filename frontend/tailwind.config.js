/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', 'Inter', 'Tahoma', 'sans-serif'],
        quran: ['"Amiri Quran"', 'Amiri', '"Scheherazade New"', 'serif'],
        mono: ['Inter', 'monospace'],
      },
      colors: {
        rifq: {
          canvas: '#F7F9F8',
          loginCanvas: '#F8F7F4',
          card: '#FFFFFF',
          border: '#E6ECEA',
          primary: '#0D7A5F',
          primaryHover: '#0A634D',
          primaryDark: '#064E3B',
          primaryDeep: '#042F2E',
          primarySoft: '#EAF7F2',
          gold: '#C59B43',
          goldLight: '#E3C376',
          cream: '#FFF8EB',
          creamBorder: '#F5DEC0',
          amberText: '#B45309',
          blueSoft: '#EFF6FF',
          blueText: '#1D4ED8',
          roseSoft: '#FEF2F2',
          roseText: '#DC2626',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
};
