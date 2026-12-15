import { defineConfig } from 'vite'

export default defineConfig({
  server: { proxy: { '/api': { target: process.env.API_TARGET ?? 'http://127.0.0.1:3001', changeOrigin: false } } },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500, sourcemap: false }
})
