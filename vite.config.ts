import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// Same aliases as "paths" in tsconfig.json.
const src = (dir: string) => fileURLToPath(new URL(`./src/${dir}`, import.meta.url));

export default defineConfig({
    base: './', // relative paths so the build also works on GitHub Pages
    build: { chunkSizeWarningLimit: 1000 }, // three.js alone is ~600 kB
    resolve: {
        alias: {
            '@engine': src('engine'),
            '@game': src('game'),
            '@': src(''),
        },
    },
});
