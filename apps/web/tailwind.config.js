/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#2589FF',
          orange: '#F97316',
          taupe: '#8E7D7A',
          'taupe-dark': '#6B5B58',
          gold: '#FACC15',
          green: '#22C55E',
          cream: '#FAF7F4',
          ink: '#1C1917',
          pill: '#EFE4E4',
          coral: '#EA6B66',
          periwinkle: '#4F6DF5',
        },
      },
      fontFamily: {
        sans: ['Quicksand', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Fredoka', 'system-ui', 'sans-serif'],
        brush: ['"Caveat Brush"', 'Fredoka', 'cursive'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
