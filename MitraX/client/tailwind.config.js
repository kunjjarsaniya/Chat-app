/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: {
          primary: '#FFFFFF',
          secondary: '#EBF4F1',
          accent: '#D1E8E2'
        },
        text: {
          primary: '#1A202C',
          secondary: '#718096',
          tertiary: '#A0AEC0',
        },
        brand: {
          DEFAULT: '#1E293B',
          light: '#334155',
          dark: '#0F172A',
          accent: '#4ADE80'
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
