/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        console: {
          bg: 'var(--console-bg)',
          text: 'var(--console-text)',
          textMuted: 'var(--console-text-muted)',
          textDim: 'var(--console-text-dim)',
          accent: 'var(--console-accent)',
          card: 'var(--console-card)',
          cardHover: 'var(--console-card-hover)',
          border: 'var(--console-border)',
          borderLight: 'var(--console-border-light)',
        },
      },
      animation: {
        'slide-in': 'slideIn 0.15s ease-out',
      },
      keyframes: {
        slideIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
