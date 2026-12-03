import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
// @ts-expect-error plain JavaScript, development server only
import { labPlugin } from './scripts/vite-lab-plugin.mjs';

// Client-only prototype: no proxy, no backend, no environment secrets.
export default defineConfig({
  plugins: [react(), tailwindcss(), labPlugin()],
  server: { port: 5173 },
  preview: { port: 4173 },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    css: false,
    restoreMocks: true,
  },
});
