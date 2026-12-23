/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        // Soft WhatsApp-inspired Emerald / Teal brand scale
        brand: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          350: '#49d9a4',
          400: '#25d366',
          500: '#00a884',
          600: '#009675',
          650: '#008769',
          700: '#00735b',
          800: '#005c4b',
          900: '#064e3b',
        },
        // Remap slate to soft, calm WhatsApp/Discord dark neutral tones (zero sharp neon contrast)
        slate: {
          50: '#f4f6f7',
          100: '#e9edef',
          200: '#d1d7db',
          250: '#c0c8cd',
          300: '#aebac1',
          350: '#99a8b0',
          355: '#99a8b0',
          400: '#8696a0',
          500: '#667781',
          600: '#516068',
          650: '#44525a',
          700: '#374248',
          705: '#303b42',
          750: '#2a3942',
          800: '#222e35',
          850: '#202c33',
          900: '#182229',
          905: '#141e24',
          950: '#111b21',
          955: '#0b141a',
        },
      },
      spacing: {
        '4.5': '1.125rem',
        '5.5': '1.375rem',
      },
      animation: {
        'fade-in': 'fadeIn 0.18s ease-out',
        'slide-up': 'slideUp 0.22s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.96)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
