/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'var(--ink)',
        surface: 'var(--surface)',
        line: 'var(--line)',
        ivory: 'rgb(243 239 231 / <alpha-value>)',
        muted: 'var(--muted)',
        faint: 'var(--faint)',
        accent: 'var(--accent)',
        danger: '#d98a7e',
      },
    },
  },
  plugins: [],
};
