import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { mockApi } from './mock-api/vite.ts'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), mockApi()],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/docs/*.{md,json,csv}'] } },
  test: { maxWorkers: 1 },
})
