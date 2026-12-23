import { createHash } from 'node:crypto';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The ?v= part changes with the code, so phones never keep an old copy.
// One classic script: the page also runs in sandboxed hosts where module scripts can be refused.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), { name: 'classic-script', enforce: 'post', transformIndexHtml: (h: string, ctx: any) => h.replace('./app.js', './app.js?v=' + createHash('sha256').update(ctx.bundle?.['app.js']?.code || '').digest('hex').slice(0, 10)).replace(/<script type="module" crossorigin/g, '<script defer').replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"') }],
  build: {
    target: 'es2020', chunkSizeWarningLimit: 3000, modulePreload: false,
    rollupOptions: { input: mode === 'art' ? 'art.html' : 'index.html', output: { format: 'iife', inlineDynamicImports: true, entryFileNames: 'app.js', assetFileNames: 'app.[ext]' } },
  },
}));
