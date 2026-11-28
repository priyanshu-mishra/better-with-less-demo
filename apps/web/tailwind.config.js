import containerQueries from '@tailwindcss/container-queries';
import plugin from 'tailwindcss/plugin';

/** Every colour is an RGB-channel CSS var so alpha and theatre/field overrides both work. */
const c = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  // Theme is chosen by [data-theme] on <html>, never by prefers-color-scheme.
  darkMode: ['selector', '[data-theme="theatre"]'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      paper: c('paper'),
      ink: c('ink'),
      muted: c('ink-muted'),
      navy: c('navy'),
      white: c('white'),
      sage: c('field-sage'),
      cyan: c('field-cyan'),
      blue: c('field-blue'),
      'on-blue': c('on-blue'),
      'on-blue-muted': c('on-blue-muted'),
      writer: { DEFAULT: c('writer'), ink: c('writer-ink') },
      translator: { DEFAULT: c('translator'), ink: c('translator-ink') },
      matcher: { DEFAULT: c('matcher'), ink: c('matcher-ink') },
      llm: { DEFAULT: c('llm'), ink: c('llm-ink') },
      extension: c('extension'),
      baseline: { DEFAULT: c('baseline'), ink: c('baseline-ink') },
      fail: { DEFAULT: c('fail'), ink: c('fail-ink') },
    },
    fontSize: {
      display: ['var(--t-display)', { lineHeight: 'var(--lh-display)', letterSpacing: '-0.02em', fontWeight: '600' }],
      title: ['var(--t-title)', { lineHeight: 'var(--lh-title)', letterSpacing: '-0.015em', fontWeight: '600' }],
      heading: ['var(--t-heading)', { lineHeight: 'var(--lh-heading)', letterSpacing: '-0.01em', fontWeight: '600' }],
      lead: ['var(--t-lead)', { lineHeight: 'var(--lh-lead)', letterSpacing: '0em', fontWeight: '400' }],
      body: ['var(--t-body)', { lineHeight: 'var(--lh-body)', letterSpacing: '0em', fontWeight: '400' }],
      label: ['var(--t-label)', { lineHeight: 'var(--lh-label)', letterSpacing: '0.04em', fontWeight: '600' }],
      mono: ['var(--t-mono)', { lineHeight: 'var(--lh-mono)', letterSpacing: '0em', fontWeight: '500' }],
    },
    fontFamily: {
      sans: ['"Archivo Variable"', 'Archivo', 'Arial', 'sans-serif'],
      mono: ['"Martian Mono Variable"', '"Martian Mono"', 'ui-monospace', 'monospace'],
    },
    // One 8 px module. Whole modules only.
    spacing: {
      0: '0px',
      px: '1px',
      0.5: '2px',
      m1: '8px',
      m2: '16px',
      m3: '24px',
      m4: '32px',
      m5: '40px',
      m6: '48px',
      m7: '56px',
      m8: '64px',
      m9: '72px',
      m10: '80px',
      m12: '96px',
      m14: '112px',
      m16: '128px',
      // sub-module hairlines for rules and optical nudges only
      '2px': '2px',
      '3px': '3px',
      '4px': '4px',
    },
    borderRadius: { none: '0', DEFAULT: '0' },
    boxShadow: {},
    dropShadow: {},
    borderWidth: { DEFAULT: '2px', 0: '0px', 1: '1px', 2: '2px', 3: '3px', 4: '4px' },
    extend: {
      transitionTimingFunction: { programme: 'var(--ease)' },
      transitionDuration: { d1: 'var(--d1)', d2: 'var(--d2)', d3: 'var(--d3)', wipe: 'var(--dwipe)' },
      containers: { 'q-s': '480px', 'q-m': '720px', 'q-l': '1024px', 'q-xl': '1280px' },
      maxWidth: { measure: '65ch' },
      minHeight: { touch: '56px' },
      height: { touch: '56px' },
    },
  },
  plugins: [
    containerQueries,
    plugin(({ addVariant }) => {
      addVariant('theatre', '[data-theme="theatre"] &');
      addVariant('present', '[data-mode="present"] &');
      addVariant('reader', '[data-mode="read"] &');
      addVariant('motion-ok', '@media (prefers-reduced-motion: no-preference)');
    }),
  ],
};
