import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  server: { proxy: { '/api':'http://127.0.0.1:8787' }, fs:{deny:['.env','.env.*','**/.env.gallery/**','**/.local/**','**/.git/**','*.{crt,pem}']} },
  define: {
    __PUBLISHED_CAMPUS_LAYOUT__: readFileSync(new URL('./public/campus-layout.json', import.meta.url), 'utf8'),
  },
  plugins: [react()],
})
