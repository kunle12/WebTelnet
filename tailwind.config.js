/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  theme: {
    extend: {
      colors: {
        'apple-gray': '#f5f5f7',
        'apple-dark': '#1d1d1f',
        'apple-blue': '#0071e3',
        'apple-green': '#34c759',
        'apple-red': '#ff3b30'
      },
      fontFamily: {
        'mono': ['SF Mono', 'Monaco', 'Menlo', 'monospace']
      }
    }
  },
  plugins: []
}
