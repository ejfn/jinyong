import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  if (mode === 'canvas') {
    return {
      plugins: [viteSingleFile()],
      build: {
        outDir: 'dist/canvas',
        emptyOutDir: true,
        modulePreload: false,
      },
    };
  }
  return {
    base: './',
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
  };
});
