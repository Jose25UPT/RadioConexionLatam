/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Lienzo de marca: púrpura profundo (base de las secciones oscuras)
        ink: {
          50: '#FAF5FF',
          100: '#F3E8FF',
          200: '#E9D5FF',
          300: '#D8B4FE',
          400: '#C084FC',
          500: '#A855F7',
          600: '#9333EA',
          700: '#7E22CE',
          800: '#6B21A8',
          850: '#581C87',
          900: '#3B0764',
          950: '#1E0B33',
        },
        // Fucsia → rosa: acento principal de la emisora
        brand: {
          50: '#FDF4FF',
          100: '#FAE8FF',
          200: '#F5D0FE',
          300: '#F0ABFC',
          400: '#E879F9',
          500: '#D946EF',
          600: '#C026D3',
          700: '#A21CAF',
          800: '#86198F',
          900: '#701A75',
          950: '#4A044E',
        },
        // Ámbar de premios / acentos editoriales
        gold: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309',
          800: '#92400E',
          900: '#78350F',
        },
      },
      fontFamily: {
        // Tipografía única para todo el sitio: Arial / Helvetica (estilo retail, Ripley-Saga)
        sans: ['Arial', 'Helvetica Neue', 'Helvetica', 'Liberation Sans', 'sans-serif'],
        display: ['Arial', 'Helvetica Neue', 'Helvetica', 'Liberation Sans', 'sans-serif'],
      },
      letterSpacing: {
        label: '0.18em',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.75rem',
      },
      boxShadow: {
        card: '0 24px 60px -32px rgba(0, 0, 0, 0.9)',
        lift: '0 40px 80px -40px rgba(0, 0, 0, 0.95)',
        glow: '0 0 0 1px rgba(217, 70, 239, 0.35), 0 24px 60px -24px rgba(217, 70, 239, 0.45)',
        gold: '0 0 0 1px rgba(251, 191, 36, 0.35), 0 24px 60px -28px rgba(251, 191, 36, 0.4)',
        inset: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.06)',
      },
      backgroundImage: {
        'brand-line': 'linear-gradient(90deg, transparent, rgba(217,70,239,.55), rgba(251,191,36,.55), transparent)',
        'gold-line': 'linear-gradient(90deg, transparent, rgba(251,191,36,.5), transparent)',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        eq: {
          '0%, 100%': { transform: 'scaleY(0.25)' },
          '50%': { transform: 'scaleY(1)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        softPulse: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
      animation: {
        marquee: 'marquee 38s linear infinite',
        eq: 'eq 1.1s ease-in-out infinite',
        'fade-up': 'fadeUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
        'soft-pulse': 'softPulse 2.4s ease-in-out infinite',
        shimmer: 'shimmer 1.8s linear infinite',
        'float-slow': 'floatSlow 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
