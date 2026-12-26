/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { communityPlugin } from './server/community/communityPlugin';
import { webProxyPlugin } from './server/webProxy';
import { seoPlugin } from './seo/seoPlugin';

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  // Unknown addresses get a 404, as on the public site
  appType: 'mpa',
  plugins: [react(), webProxyPlugin(), communityPlugin(), seoPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  assetsInclude: ['**/*.bin', '**/*.wasm', '**/*.iso'],
  server: {
    port: 5173,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
  },
  preview: {
    port: 4173,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: { index: 'index.html', about: 'about.html', 404: '404.html' },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
  },
});
