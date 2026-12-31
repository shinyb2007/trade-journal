/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Neue Montreal"',
          'Manrope',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Trebuchet MS"',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      colors: {
        tv: {
          bg: '#F0F3FA',
          surface: '#FFFFFF',
          hover: '#F8F9FD',
          border: '#E0E3EB',
          text: '#131722',
          muted: '#787B86',
          blue: '#2962FF',
          blueSoft: '#E3ECFF',
          teal: '#089981',
          tealSoft: '#E6F5F2',
          red: '#F23645',
          redSoft: '#FDECEF',
        },
      },
    },
  },
  plugins: [],
};
