import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Never load .env files into the client build; public config is explicit.
  envDir: false,
  server: {
    proxy: {
      // Express compares the request Host with the browser Origin for auth mutations.
      '/api': { target: 'http://127.0.0.1:3000', changeOrigin: false },
    },
  },
})
