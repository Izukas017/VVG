import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Puerto fijo para que Tauri sepa dónde está el dev server
export default defineConfig({
  // Rutas relativas: funciona en GitHub Pages (subcarpeta /VVG/) y en Tauri
  base: './',
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  envPrefix: ['VITE_', 'TAURI_'],
})
