import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({command}) => ({
  plugins:[react()],
  base: command==='build' ? '/static/spa/' : '/',
  build:{outDir:'../backend/static/spa',emptyOutDir:true},
  server:{proxy:{'/api':'http://127.0.0.1:8000','/media':'http://127.0.0.1:8000','/admin':'http://127.0.0.1:8000','/static':'http://127.0.0.1:8000'}}
}))
