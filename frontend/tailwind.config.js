/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F2F5F1', ink: '#12251C', canopy: { DEFAULT: '#14513B', dark: '#0C3A2A', soft: '#DCE9E0' },
        sun: '#E8B93A', river: '#2C7A8C', clay: '#B5533C', mute: '#5C6F64', line: '#D3DDD6',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"Public Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
