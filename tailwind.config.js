/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter Variable',
          'Inter',
          'Noto Serif Gujarati',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        gujarati: ['Noto Serif Gujarati', 'Inter Variable', 'Inter', 'serif'],
      },
      colors: {
        brand: {
          DEFAULT: '#1967DB',
          50: '#F0F6FF',
          100: '#E2EDFD',
          200: '#BDD5FA',
          300: '#88B2F2',
          400: '#538FEA',
          500: '#1967DB',
          600: '#175ABF',
          700: '#174EA1',
          800: '#143D7B',
          900: '#0F2C57',
        },
        navy: {
          DEFAULT: '#00053D',
          700: '#101650',
          800: '#0A0F4A',
          900: '#00053D',
        },
        ink: {
          DEFAULT: '#0E1B2B',
          soft: '#3C4A5C',
          muted: '#6A7686',
          faint: '#98A2B0',
        },
        line: {
          DEFAULT: '#E3E8EF',
          strong: '#CBD3DF',
        },
        canvas: '#F7F9FC',
        success: {
          50: '#E8F8EF',
          100: '#CDF0DD',
          600: '#0E8A4F',
          700: '#0A6E3E',
        },
        warning: {
          50: '#FFF5E0',
          100: '#FFE8B8',
          600: '#B76E00',
          700: '#925800',
        },
        danger: {
          50: '#FDECEC',
          100: '#FAD2D2',
          600: '#D1293D',
          700: '#A91E2F',
        },
        info: {
          50: '#E6F6FB',
          100: '#C7EBF6',
          600: '#0A7EA4',
          700: '#086584',
        },
        violet: {
          50: '#F1EDFF',
          600: '#5B3FD6',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(14, 27, 43, 0.04), 0 1px 3px rgba(14, 27, 43, 0.04)',
        pop: '0 8px 24px rgba(14, 27, 43, 0.12), 0 2px 6px rgba(14, 27, 43, 0.06)',
        drawer: '-12px 0 40px rgba(14, 27, 43, 0.14)',
      },
      borderRadius: {
        card: '14px',
      },
      screens: {
        '3xl': '1620px',
      },
      keyframes: {
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'pop-in': {
          '0%': { opacity: '0', transform: 'translateY(6px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.15s ease-out',
        'pop-in': 'pop-in 0.18s ease-out',
        shimmer: 'shimmer 1.4s linear infinite',
      },
    },
  },
  plugins: [],
};
