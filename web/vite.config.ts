import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Local-first: no backend, no proxy. Pure static SPA.
export default defineConfig({
  plugins: [react()],
  server: { port: 5180 },
  preview: { port: 5180 },
  build: { target: 'es2020' },
});
