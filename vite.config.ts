import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    rollupOptions: {
      input: { index: 'index.html', math: 'src/math/index.ts' },
      preserveEntrySignatures: 'strict',
      output: {
        entryFileNames: entry => entry.name === 'math' ? 'assets/math.js' : 'assets/[name]-[hash].js',
      },
    },
  },
})
