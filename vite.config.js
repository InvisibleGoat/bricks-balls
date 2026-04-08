// File: bricks-balls/vite.config.js
// Arcade Layer - Bricks & Balls Build Config
// v1.0.0
//
// Build output goes to dist/ — copy contents to:
//   wryon/public/games/bricks-balls/
//
// Dev server runs standalone at localhost:5173
// Production integrates with shared-header.js, game-shell.js, etc.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  // Base path when deployed under /games/bricks-balls/
  base: '/games/bricks-balls/',

  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Single chunk for simplicity — game is small
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },

  server: {
    port: 5173,
    open: true,
  },
});
