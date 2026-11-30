// BANC D'ESSAI (ne va jamais dans l'APK) : configuration Vite du banc d'essai.
// Remplace @capacitor/core par tools/harness-maj/core.ts, qui redonne tout le
// vrai module sauf registerPlugin('AppUpdate').
// Démarrage : npm run harness:maj   (port 5176)
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  base: './',
  resolve: { alias: { '@capacitor/core': path.resolve(__dirname, 'core.ts') } },
  optimizeDeps: { exclude: ['@capacitor/core'] },
  server: { host: '127.0.0.1', port: 5176, strictPort: true },
})
