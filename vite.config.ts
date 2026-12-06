import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: { proxy: { '/api': 'http://127.0.0.1:8080' } },
  preview: { proxy: { '/api': 'http://127.0.0.1:8080' } },
  build: {
    rollupOptions: {
      input: { entry: resolve('index.html'), catalog: resolve('fakedex.html'), manage: resolve('manage.html'), login: resolve('login.html') },
    },
  },
});
