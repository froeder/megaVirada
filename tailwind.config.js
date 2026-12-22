/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#04100c', 900: '#07180f', 800: '#0b2218', 700: '#10301f' },
        gold: { 300: '#f3dc8a', 400: '#e8c658', 500: '#d4a72c', 600: '#b08a1d' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], display: ['"Playfair Display"', 'serif'] },
      keyframes: {
        pop: {
          '0%': { transform: 'scale(0) rotate(-120deg)', opacity: '0' },
          '70%': { transform: 'scale(1.15) rotate(8deg)' },
          '100%': { transform: 'scale(1) rotate(0)', opacity: '1' },
        },
        shimmer: { '0%': { backgroundPosition: '0% 50%' }, '100%': { backgroundPosition: '200% 50%' } },
      },
      animation: { pop: 'pop .55s cubic-bezier(.2,.9,.3,1.2) both', shimmer: 'shimmer 4s linear infinite' },
    },
  },
  plugins: [],
}
