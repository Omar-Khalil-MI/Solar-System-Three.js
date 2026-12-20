import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative paths so the build also works on GitHub Pages
  build: { chunkSizeWarningLimit: 1000 }, // three.js alone is ~600 kB
});
