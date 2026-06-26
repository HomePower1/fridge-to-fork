/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { azureProxy } from './server/azureProxy.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load all env vars (incl. non-VITE_ secrets) for server-side use only.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [
      react(),
      azureProxy({
        url: env.AZURE_OPENAI_URL,
        model: env.AZURE_OPENAI_MODEL,
        key: env.AZURE_API_KEY,
      }),
    ],
    test: {
      environment: 'node',
      include: ['src/**/*.{test,spec}.{ts,tsx}'],
    },
  }
})
