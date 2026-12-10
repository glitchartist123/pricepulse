/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sand: '#F5F0E7',
        shell: '#EAE2D5',
        card: '#FFFCF7',
        ink: '#302820',
        muted: '#887E71',
        olive: '#77805D',
        forest: '#494E37',
        line: '#DED5C8',
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(48,40,32,0.04), 0 8px 24px -12px rgba(48,40,32,0.18)',
        lift: '0 2px 4px rgba(48,40,32,0.05), 0 18px 40px -18px rgba(48,40,32,0.28)',
      },
      borderRadius: { xl2: '1.25rem' },
    },
  },
  plugins: [],
};
