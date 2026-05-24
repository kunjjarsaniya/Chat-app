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
          primary: '#F7F5F0',
          secondary: '#ECE7DD',
          accent: '#DCEFE7',
        },
        surface: {
          DEFAULT: '#FFFCF5',
          muted: '#F3EFE6',
          glass: 'rgba(255, 252, 245, 0.78)',
          charcoal: '#17231F',
        },
        border: {
          DEFAULT: '#DDD6CA',
          strong: '#C9C0B4',
          inverse: 'rgba(255, 255, 255, 0.14)',
        },
        text: {
          primary: '#18211D',
          secondary: '#52605A',
          tertiary: '#7C8882',
          inverse: '#F8FAF7',
          danger: '#C2413B',
        },
        brand: {
          DEFAULT: '#12342D',
          light: '#1F5B4D',
          dark: '#0B221E',
          accent: '#10B981',
          soft: '#DDF7EC',
          muted: '#A7F3D0',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['"General Sans"', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 18px 60px rgba(18, 52, 45, 0.10)',
        card: '0 10px 30px rgba(18, 52, 45, 0.08)',
      }
    },
  },
  plugins: [],
}
