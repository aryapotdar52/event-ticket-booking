import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Send /api requests to the backend
  server: { proxy: { '/api': 'http://localhost:3000' } },
});