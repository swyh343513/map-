import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  define: {
    __PUBLISHED_CAMPUS_LAYOUT__: readFileSync(new URL('./public/campus-layout.json', import.meta.url), 'utf8'),
  },
  plugins: [react()],
})
