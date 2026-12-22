import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  preview: {
    proxy: {
      '/api': process.env.EXAMGEN_API_PROXY_TARGET || 'http://127.0.0.1:8000',
    },
  },
  server: {
    proxy: {
      '/api': process.env.EXAMGEN_API_PROXY_TARGET || 'http://127.0.0.1:8000',
    },
  },
})
