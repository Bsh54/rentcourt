import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// Production build defaults to the GitHub Pages sub-path (/rentcourt/);
// set VITE_BASE=/ when deploying to a root host (Cloudflare Pages).
export default defineConfig(({ mode }) => ({
  base: process.env.VITE_BASE ?? (mode === 'production' ? '/rentcourt/' : '/'),
  plugins: [react()],
}))
