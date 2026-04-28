import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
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
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
