import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const API_TARGET = 'http://localhost:5000';
const TEST_TIME_ZONE = 'Europe/Prague';
const CHART_MODULES = /node_modules[\\/]@carbon[\\/]charts/;
const CARBON_MODULES = /node_modules[\\/]@carbon[\\/]/;
const VENDOR_MODULES = /node_modules[\\/]/;
const CARBON_CHUNK_SIZE_LIMIT_KB = 700;

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': API_TARGET,
      '/public': API_TARGET,
    },
  },
  build: {
    chunkSizeWarningLimit: CARBON_CHUNK_SIZE_LIMIT_KB,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'charts', test: CHART_MODULES, priority: 3 },
            { name: 'carbon', test: CARBON_MODULES, priority: 2 },
            { name: 'vendor', test: VENDOR_MODULES, priority: 1 },
          ],
        },
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        quietDeps: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    env: { TZ: TEST_TIME_ZONE },
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/**/test/**'],
      reporter: ['text', 'html'],
    },
  },
});
