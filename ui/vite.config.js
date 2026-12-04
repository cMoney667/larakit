import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
// Both backends embed the same files. Rust gets a copy when its package exists.
export default defineConfig({
  plugins: [react(), tailwind()],
  base: '/vendor/larakit/', publicDir: false,
  build: { outDir: '../go/assets', emptyOutDir: true, cssCodeSplit: false,
    rolldownOptions: { input: 'src/app.tsx', output: { entryFileNames: 'app.js', assetFileNames: '[name][extname]', codeSplitting: false } } },
});
