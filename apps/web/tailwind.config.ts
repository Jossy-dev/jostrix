import type { Config } from 'tailwindcss';

const tokens = [
  'canvas',
  'surface',
  'nav',
  'tooltip',
  'inset',
  'field',
  'ink',
  'copy',
  'muted',
  'control',
  'line',
  'accent',
  'hover',
  'selected',
  'focus',
  'chart',
  'track',
  'overlay',
  ...['success', 'danger', 'warning', 'info'].flatMap((tone) => [
    tone,
    tone + 'Soft',
    tone + 'Line',
  ]),
];

export default {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: Object.fromEntries(tokens.map((name) => [name, 'var(--' + name + ')'])),
      borderRadius: { lg: '7px', xl: '12px' },
      fontFamily: {
        mono: ['var(--font-mono)', 'monospace'],
        sans: ['var(--font-sans)', 'sans-serif'],
      },
    },
  },
} satisfies Config;
