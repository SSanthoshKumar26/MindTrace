/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        void: 'rgb(var(--c-void) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        elevated: 'rgb(var(--c-elevated) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        'line-strong': 'rgb(var(--c-line-strong) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        'ink-secondary': 'rgb(var(--c-ink-secondary) / <alpha-value>)',
        'ink-muted': 'rgb(var(--c-ink-muted) / <alpha-value>)',

        /* Ink surfaces with cobalt and cyan learning signals. */
        navy: {
          950: '#10171D',
          900: '#172129',
          850: '#222D36',
          700: '#374751',
          600: '#53636C',
        },
        ivory: {
          50: '#FBFAF5',
          100: '#F1EFE7',
          200: '#E8E5DA',
          300: '#D9D5C8',
          400: '#BDB7A9',
        },
        charcoal: '#151D25',
        ash: '#F1F1EC',
        slateink: '#9AA6AC',
        signal: {
          DEFAULT: 'rgb(var(--role-accent, 113 174 182) / <alpha-value>)',
          muted: 'rgb(var(--role-accent-muted, 80 141 151) / <alpha-value>)',
          soft: 'rgb(var(--role-accent, 113 174 182) / 0.14)',
        },
        cyan: {
          intel: 'rgb(var(--role-accent, 113 174 182) / <alpha-value>)',
          muted: 'rgb(var(--role-accent-muted, 80 141 151) / <alpha-value>)',
        },
        status: {
          success: '#57977B',
          warning: '#B58A4E',
          error: '#B96C68',
        },
      },
      fontFamily: {
        serif: ['"Newsreader"', 'Georgia', 'Cambria', 'serif'],
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.02em' }],
        micro: ['0.625rem', { lineHeight: '0.875rem', letterSpacing: '0.06em' }],
      },
      borderRadius: {
        none: '0px',
        xs: '6px',
        sm: '8px',
        md: '10px',
        lg: '12px',
        xl: '16px',
        '2xl': '20px',
        '3xl': '28px',
        full: '9999px',
      },
      boxShadow: {
        paper: '0 1px 2px rgba(23,20,26,0.04), 0 8px 24px -16px rgba(23,20,26,0.12)',
        console: '0 2px 6px rgba(23,20,26,0.05), 0 22px 48px -20px rgba(23,20,26,0.14)',
        soft: '0 1px 2px rgba(23,20,26,0.04), 0 6px 18px -10px rgba(23,20,26,0.10)',
        card: '0 1px 2px rgba(23,20,26,0.03), 0 6px 18px -14px rgba(23,20,26,0.10)',
        editorial: '0 18px 44px -22px rgba(23,20,26,0.16)',
        panel: '0 0 0 1px rgb(var(--c-line) / 0.85)',
        float: '0 16px 40px -12px rgba(23,20,26,0.18), 0 2px 8px rgba(23,20,26,0.06)',
      },
      backgroundImage: {
        'grid-dark':
          'radial-gradient(rgba(243,238,243,0.09) 1px, transparent 1px)',
        'grid-light':
          'radial-gradient(rgba(23,20,26,0.06) 1px, transparent 1px)',
        'dot-dark': 'radial-gradient(rgba(23,20,26,0.08) 1px, transparent 1px)',
      },
      backgroundSize: {
        grid: '28px 28px',
        'grid-sm': '20px 20px',
        dot: '20px 20px',
      },
    },
  },
  plugins: [],
};
