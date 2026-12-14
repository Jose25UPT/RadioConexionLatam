/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Lienzo editorial: negro ciruela profundo
        ink: {
          50: '#F7F6F9',
          100: '#EFEDF3',
          200: '#DDD9E5',
          300: '#C1BBD0',
          400: '#9F96B4',
          500: '#7D7393',
          600: '#655C78',
          700: '#524A61',
          800: '#3A3446',
          850: '#241F2D',
          900: '#171320',
          950: '#0B0910',
        },
        // Rojo emisora (marca principal)
        brand: {
          50: '#FFF1F4',
          100: '#FFE0E7',
          200: '#FFC2CF',
          300: '#FF93AB',
          400: '#FB5C80',
          500: '#EC2D5C',
          600: '#D01545',
          700: '#AE0B38',
          800: '#8F0C33',
          900: '#780D30',
          950: '#420415',
        },
        // Dorado de premios / acentos editoriales
        gold: {
          50: '#FDF8ED',
          100: '#F8EDD3',
          200: '#F0DBA5',
          300: '#E7C272',
          400: '#DFA94B',
          500: '#D08F2C',
          600: '#B06F22',
          700: '#8C531E',
          800: '#74431F',
          900: '#623A1E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Fraunces', 'Iowan Old Style', 'Georgia', 'serif'],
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
        glow: '0 0 0 1px rgba(236, 45, 92, 0.35), 0 24px 60px -24px rgba(236, 45, 92, 0.45)',
        gold: '0 0 0 1px rgba(223, 169, 75, 0.35), 0 24px 60px -28px rgba(223, 169, 75, 0.4)',
        inset: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.06)',
      },
      backgroundImage: {
        'brand-line': 'linear-gradient(90deg, transparent, rgba(236,45,92,.55), rgba(223,169,75,.55), transparent)',
        'gold-line': 'linear-gradient(90deg, transparent, rgba(223,169,75,.5), transparent)',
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
