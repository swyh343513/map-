import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { attachLive } from './server/live.mjs'

export default defineConfig({
  base: './',
  assetsInclude: ['**/*.bin'],
  server: { proxy: { '/api':'http://127.0.0.1:8787' }, fs:{deny:['.env','.env.*','**/.env.gallery/**','**/.git/**','*.{crt,pem}']} },
  define: {
    __PUBLISHED_CAMPUS_LAYOUT__: readFileSync(new URL('./public/campus-layout.json', import.meta.url), 'utf8'),
  },
  plugins: [react(),{
    name:'campus-live',
    configureServer({httpServer}){if(httpServer)attachLive(httpServer)},
    configurePreviewServer({httpServer}){if(httpServer)attachLive(httpServer)},
  }],
})
