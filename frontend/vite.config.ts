import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'RTCAREFLOW_')
  const backend = env.RTCAREFLOW_API_URL || 'http://localhost:5000'
  return {
    plugins: [react()],
    server: {
      proxy: { '/api': backend, '/public': backend }
    }
  }
})
