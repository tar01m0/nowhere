import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/node_modules/three/build/three.core.js')) return 'three-core';
          if (id.includes('/node_modules/three/build/')) return 'three-renderer';
        },
      },
      input: {
        game: resolve(import.meta.dirname, 'index.html'),
        lightingLab: resolve(import.meta.dirname, 'lighting-lab.html'),
        weaponLab: resolve(import.meta.dirname, 'weapon-lab.html'),
        stillLine: resolve(import.meta.dirname, 'still-line.html'),
      },
    },
  },
});
