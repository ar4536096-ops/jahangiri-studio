/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#14121A',
        lilac: {
          50: '#F8F5FC',
          100: '#F1EBF9',
          200: '#E4D9F5',
          300: '#D0BCEF',
          400: '#B797E5',
          500: '#9B6FD8',
          600: '#7C4EC2',
          700: '#643CA3',
          800: '#523285',
          900: '#432A6B',
        },
      },
      fontFamily: {
        sans: ['Vazirmatn', 'Tahoma', 'system-ui', 'sans-serif'],
        nastaliq: ['"Noto Nastaliq Urdu"', 'Vazirmatn', 'serif'],
        display: ['Lalezar', 'Vazirmatn', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px rgba(20, 18, 26, 0.08)',
        pop: '0 16px 50px rgba(20, 18, 26, 0.16)',
      },
      animation: {
        'fade-in': 'fadeIn .25s ease both',
        'slide-up': 'slideUp .3s cubic-bezier(.2,.8,.2,1) both',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
