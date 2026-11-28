import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const API_TARGET = 'http://localhost:5000';
const TEST_TIME_ZONE = 'Europe/Prague';
const CHART_MODULES = /node_modules[\\/]@carbon[\\/]charts/;
const CARBON_MODULES = /node_modules[\\/]@carbon[\\/]/;
// The texts, locale data and themes of UI5 are imported on demand, one file
// per language. They are left out of the groups below, which would otherwise
// pull every language into the chunk that is loaded on start.
const UI5_MODULES = /node_modules[\\/]@ui5[\\/](?!.*[\\/]assets[\\/])/;
const VENDOR_MODULES = /node_modules[\\/](?!@ui5[\\/])/;
const UI5_CHUNK_SIZE_LIMIT_KB = 1400;
const UI5_ASSETS = '@ui5/webcomponents-react/dist/Assets.js';
const UI5_ASSETS_FOR_NODE = '@ui5/webcomponents-react/dist/Assets-node.js';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': API_TARGET,
      '/public': API_TARGET,
    },
  },
  build: {
    chunkSizeWarningLimit: UI5_CHUNK_SIZE_LIMIT_KB,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'charts', test: CHART_MODULES, priority: 3 },
            { name: 'carbon', test: CARBON_MODULES, priority: 2 },
            { name: 'ui5', test: UI5_MODULES, priority: 2 },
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
    // Node loads the JSON files of the UI5 texts and locale data only through
    // imports with a `type: 'json'` attribute, which the browser entry lacks.
    alias: { [UI5_ASSETS]: UI5_ASSETS_FOR_NODE },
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
