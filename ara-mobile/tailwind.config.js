/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ara: {
          primary:   '#0C285D',
          secondary: '#28CDFC',
          action:    '#0673FF',
          highlight: '#F05A29',
          success:   '#1B7F4F',
          warning:   '#B45309',
          danger:    '#EF4444',
        },
      },
    },
  },
  plugins: [],
};
