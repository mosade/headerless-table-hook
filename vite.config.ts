import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      'headerless-table-hook': new URL('./lib/index.ts', import.meta.url).pathname,
    },
  },
  build: {
    outDir: 'demo-dist',
  },
});
