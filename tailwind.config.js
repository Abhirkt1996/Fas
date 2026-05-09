/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        indigo: {
          50: 'var(--color-primary-50)',
          100: 'var(--color-primary-100)', // Primary Container
          200: 'var(--color-primary-200)',
          300: 'var(--color-primary-300)',
          400: 'var(--color-primary-400)',
          500: 'var(--color-primary-500)', // Primary
          600: 'var(--color-primary-600)',
          700: 'var(--color-primary-700)',
          800: 'var(--color-primary-800)',
          900: 'var(--color-primary-900)', // On Primary Container
        },
        slate: {
          50: '#fcfcff',  // Surface
          100: '#f3edf7', // Surface Variant
          200: '#e7e0ec',
          300: '#cac4d0',
          400: '#938f99',
          500: '#79747e', // Outline
          600: '#49454f', // On-Surface Variant
          700: '#313033',
          800: '#1c1b1f', // On-Surface
          900: '#141218',
        }
      },
      borderRadius: {
        'md': '12px',
        'lg': '16px',
        'xl': '24px',
        '2xl': '28px',
      }
    },
  },
  plugins: [],
}

// Config updated for darkMode support
