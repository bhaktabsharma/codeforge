import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages serves the project at /codeforge/. Override with VITE_BASE=/ for other hosts.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/codeforge/',
  plugins: [react(), tailwindcss()],
  build: { target: 'es2022', sourcemap: false },
  // Engine workers load their language on demand, which needs ES module workers.
  worker: { format: 'es' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // Real Python loads in several test files at once, which is slow on small machines.
    testTimeout: 40_000,
  },
});
