/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#2589FF',
          orange: '#F97316',
          taupe: '#887775',
          'taupe-dark': '#5E504E',
          gold: '#FACC15',
          green: '#22C55E',
          cream: '#FAF7F4',
          ink: '#1C1917',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Fredoka', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
