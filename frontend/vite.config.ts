import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': 'http://localhost:3000',
      '/users': 'http://localhost:3000',
      '/services': 'http://localhost:3000',
      '/portfolio-items': 'http://localhost:3000',
      '/availability-slots': 'http://localhost:3000',
      '/orders': 'http://localhost:3000',
      '/calendar-events': 'http://localhost:3000',
      '/conversations': 'http://localhost:3000',
      '/messages': 'http://localhost:3000',
      '/reviews': 'http://localhost:3000',
      '/favorites': 'http://localhost:3000',
    },
  },
})
