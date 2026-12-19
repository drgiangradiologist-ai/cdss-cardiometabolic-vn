/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `vite build --mode single` -> one self-contained dist-single/index.html (opens via file://, no server)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist' },
  define: { __SINGLE_FILE__: JSON.stringify(mode === 'single') },
  test: { include: ['src/tests/**/*.test.ts'], environment: 'node' },
}))
