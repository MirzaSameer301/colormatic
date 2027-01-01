/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: '1rem',
        sm: '1.5rem',
        lg: '2rem',
        xl: '2.5rem',
      },
      screens: {
        '2xl': '1320px',
      },
    },
    extend: {
      colors: {
        canvas: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        'surface-muted': 'var(--color-surface-muted)',
        ink: 'var(--color-text)',
        muted: 'var(--color-text-muted)',
        accent: {
          DEFAULT: 'var(--color-accent)',
          hover: 'var(--color-accent-hover)',
          soft: 'var(--color-accent-soft)',
          ink: 'var(--color-accent-ink)',
        },
        border: 'var(--color-border)',
        'border-strong': 'var(--color-border-strong)',
        lavender400: 'var(--color-lavender-400)',
        lavender500: 'var(--color-lavender-500)',
        lavender600: 'var(--color-lavender-600)',
        orange400: 'var(--color-orange-400)',
        orange500: 'var(--color-orange-500)',
        orange600: 'var(--color-orange-600)',
        sun: 'var(--color-sun)',
        plum: 'var(--color-plum)',
        cream: 'var(--color-cream)',
        'glass-light': 'var(--color-glass-light)',
        'glass-dark': 'var(--color-glass-dark)',
        'glass-solid': 'var(--color-glass-solid)',
        success: {
          DEFAULT: 'var(--color-success)',
          soft: 'var(--color-success-soft)',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          soft: 'var(--color-warning-soft)',
        },
        danger: {
          DEFAULT: 'var(--color-danger)',
          soft: 'var(--color-danger-soft)',
        },
      },
      fontFamily: {
        heading: ['Bricolage Grotesque Variable', 'Bricolage Grotesque', 'system-ui', 'sans-serif'],
        sans: ['DM Sans Variable', 'DM Sans', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        card: '0.875rem',
        control: '0.625rem',
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(36, 20, 52, 0.05)',
        card: '0 4px 16px -4px rgba(36, 20, 52, 0.08)',
        elevated: '0 16px 40px -12px rgba(36, 20, 52, 0.16)',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
