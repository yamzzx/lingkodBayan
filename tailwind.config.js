/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { display: ['DM Sans', 'sans-serif'], sans: ['DM Sans', 'sans-serif'] },
      colors: {
        ink: '#102847',
        civic: '#102847',
        sun: '#F5B33D',
        teal: {
          50: '#eef2f7',
          100: '#dce4ee',
          200: '#bdccdd',
          300: '#9db3ce',
          400: '#7896ba',
          500: '#52769f',
          600: '#345b83',
          700: '#102847',
          800: '#0d2039',
          900: '#091a30',
          950: '#061326',
        },
        amber: {
          50: '#fff9eb',
          100: '#fff0cc',
          200: '#ffe19a',
          300: '#fbd06f',
          400: '#F5B33D',
          500: '#e3a02e',
          600: '#c88b27',
          700: '#a8751f',
          800: '#865d19',
          900: '#644514',
          950: '#3e2b0d',
        },
      },
    },
  },
  plugins: [],
}
