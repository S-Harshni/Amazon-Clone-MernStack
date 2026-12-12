import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'url';

// VITE_BASE is set for the GitHub Pages build (served from /Amazon-Clone-MernStack/).
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  resolve: {
    alias: { '@shared': fileURLToPath(new URL('../shared', import.meta.url)) },
  },
  server: {
    port: 5102,
    strictPort: true,
    fs: { allow: ['..'] },
    proxy: { '/api': 'http://localhost:8102' },
  },
  preview: { port: 5102, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
    css: false,
  },
});
