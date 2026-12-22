import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Chemins relatifs : le site marche aussi dans un sous-dossier, comme sur GitHub Pages.
  base: './',
  plugins: [react()],
  worker: { format: 'es' },
  server: { proxy: { '/api': 'http://localhost:3000' } },
})
