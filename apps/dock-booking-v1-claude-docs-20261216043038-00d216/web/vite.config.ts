import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Dev: Vite on 5173 proxies the API to the Hono process on 4173. Build: static files served by the API process.
export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173, proxy: { '/api': { target: 'http://127.0.0.1:4173', changeOrigin: false }, '/health': 'http://127.0.0.1:4173' } },
  build: { target: 'es2023', chunkSizeWarningLimit: 1500 }
})
