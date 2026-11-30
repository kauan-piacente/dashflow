import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/')
          if (
            normalized.includes('/node_modules/vue/') ||
            normalized.includes('/node_modules/@vue/') ||
            normalized.includes('/node_modules/vue-router/') ||
            normalized.includes('/node_modules/pinia/') ||
            normalized.includes('/node_modules/axios/')
          ) {
            return 'vue-vendor'
          }
          if (
            normalized.includes('/node_modules/chart.js/') ||
            normalized.includes('/node_modules/vue-chartjs/') ||
            normalized.includes('/node_modules/chartjs-plugin-datalabels/')
          ) {
            return 'charts-vendor'
          }
        },
      },
    },
  },
})
