import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const proxyTo = (target) => ({
  target,
  changeOrigin: true,
  rewrite: (path) => path.replace(/^\/api/, ''),
  configure: (proxy) => {
    proxy.on('proxyReq', (proxyReq) => {
      proxyReq.removeHeader('origin')
    })
  },
})

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/feedbacks': proxyTo('http://localhost:8086'),
      '/api': proxyTo('http://localhost:8087'),
    },
  },
})
