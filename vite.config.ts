import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'
import { serviceWorker } from './sw-plugin.ts'

// Dos páginas: VVG (index.html) y Gato MapMaker (mapmaker.html).
// Comparten origen, así que también comparten la biblioteca de mapas (IndexedDB).
export default defineConfig({
  // Rutas relativas: funciona en GitHub Pages (subcarpeta /VVG/) y en Tauri
  base: './',
  plugins: [react(), tailwindcss(), serviceWorker()],
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  envPrefix: ['VITE_', 'TAURI_'],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        mapmaker: resolve(__dirname, 'mapmaker.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('/mapmaker/src/engine/objects/')) return 'mapmaker-props'
          if (id.includes('/mapmaker/src/engine/animals')) return 'mapmaker-animals'
          if (id.includes('/mapmaker/src/engine/surfaces')) return 'mapmaker-surfaces'
        },
      },
    },
  },
})
