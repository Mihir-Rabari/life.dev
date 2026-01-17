/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fef3e2',
          100: '#fde4b6',
          200: '#fcd486',
          300: '#fbc456',
          400: '#fab526',
          500: '#f9a50a',
          600: '#e69500',
          700: '#cc8400',
          800: '#b37300',
          900: '#996200',
        }
      }
    },
  },
  plugins: [],
}
