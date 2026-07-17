/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Sora"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        venue: {
          bg: '#0B1120',
          panel: '#121A2E',
          panel2: '#1A2540',
          line: '#26324D',
          text: '#E7ECF7',
          sub: '#8C99B8',
        },
        boy: {
          DEFAULT: '#3E7BFA',
          soft: '#1B2A4E',
        },
        girl: {
          DEFAULT: '#F0568C',
          soft: '#3A1B31',
        },
        ok: '#2FD180',
        warn: '#F5A623',
        danger: '#F0563E',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
