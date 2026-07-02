/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0B0D10',
        graphite: '#15181D',
        porcelain: '#F5F6F8',
        mist: '#8B92A0',
        signal: '#4C7DFF',
        brass: '#D4A656',
      },
      fontFamily: {
        serif: ['var(--font-fraunces)', 'serif'],
        sans: ['var(--font-jakarta)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
