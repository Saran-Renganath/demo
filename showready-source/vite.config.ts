import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Builds to a single self-contained dist/index.html for GitHub Pages
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
})
