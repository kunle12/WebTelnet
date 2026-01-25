import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  plugins: [svelte()],
  build: {
    target: 'esnext',
    lib: {
      entry: './src/lib/index.js',
      name: 'WebTelnet',
      fileName: (format) => `webtelnet.${format}.js`
    }
  }
})
